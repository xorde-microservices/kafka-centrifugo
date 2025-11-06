import { Injectable, Logger } from '@nestjs/common';
import { Admin, Consumer, Kafka, logCreator, LogEntry, logLevel, Producer, ProducerRecord } from 'kafkajs';
import { KafkaMessageExt, IMessagePayload } from './interfaces/IMessagePayload';
import { kafkaConfig } from './config/config';
import { EKafkaStatus } from './enums/EKafkaStatus';
import { IKafkaTopicConsumerOptions, KafkaDecoratorsInterface, TKafkaTopicHandlers } from './kafka.decorator';
import { EventEmitter } from 'events';
import { keyValue } from 'ferramenta';
import { p } from '@xorde-labs/log-utils/dist/types';

class KafkaStatus {
	consumer: EKafkaStatus = EKafkaStatus.DISCONNECTED;
	producer: EKafkaStatus = EKafkaStatus.DISCONNECTED;
	admin: EKafkaStatus = EKafkaStatus.DISCONNECTED;
}

class EventService extends EventEmitter {
	protected readonly logger = new Logger(this.constructor.name);
}

type TOnSubscribeHandler = (topic: string) => void;

@Injectable()
export class KafkaService extends EventService {
	private readonly config = kafkaConfig().kafka;
	private topicHandlers: TKafkaTopicHandlers = KafkaDecoratorsInterface.handlers;
	private kafkaStatus: KafkaStatus = new KafkaStatus();
	private kafka: Kafka;
	private readonly consumer: Consumer;
	private producer: Producer;
	private admin: Admin;
	private onSubscribeHandlers: TOnSubscribeHandler[] = [];
	private availableTopics: string[] = [];
	errorsCount = 0;

	constructor() {
		super();
		this.logger.log('Topics Handlers: ' + keyValue(this.topicHandlers.map((m) => m.topic)));
		// Assign self to global variable to allow access from decorators
		KafkaDecoratorsInterface.serviceInstance = this;

		this.kafka = new Kafka({
			logCreator: this.logCreator as logCreator,
			...this.config.client,
		});

		this.admin = this.kafka.admin();

		this.consumer = this.kafka.consumer({
			...this.config.consumer,
		});

		this.consumer.on('consumer.connect', () => (this.kafkaStatus.consumer = EKafkaStatus.CONNECTED));
		this.consumer.on('consumer.crash', () => (this.kafkaStatus.consumer = EKafkaStatus.ERROR));
		this.consumer.on('consumer.disconnect', () => (this.kafkaStatus.consumer = EKafkaStatus.DISCONNECTED));

		this.producer = this.kafka.producer();

		this.producer.on('producer.connect', () => {
			this.logger.log('Producer connected');
			this.kafkaStatus.producer = EKafkaStatus.CONNECTED;
		});
		this.producer.on('producer.disconnect', () => (this.kafkaStatus.producer = EKafkaStatus.DISCONNECTED));
	}

	private logError(entry: LogEntry, level: number) {
		this.logger.error(`${entry.label}-${level} [Kafka:${entry.namespace}] ${entry.log.message}`);
		this.errorsCount++;
	}

	private logCreator: logCreator = (level: logLevel) => {
		switch (level) {
			case logLevel.ERROR:
				return (entry: LogEntry) => {
					this.logError(entry, level);
				};
			default:
				return (entry: LogEntry) => {
					if (entry.label == 'ERROR') {
						this.logError(entry, level);
					} else {
						this.logger.verbose(`${entry.label}-${level} [Kafka:${entry.namespace}] ${entry.log.message}`);
					}
				};
		}
	};

	private async run() {
		await this.consumer.run({
			eachMessage: async (payload: IMessagePayload) => this.handleMessage(payload),
		});
	}

	async onModuleInit() {
		try {
			this.kafkaStatus.producer = EKafkaStatus.CONNECTING;
			await this.producer.connect();
			this.kafkaStatus.producer = EKafkaStatus.CONNECTED;
		} catch (e) {
			this.kafkaStatus.producer = EKafkaStatus.ERROR;
			this.logger.error(e);
			this.errorsCount++;
		}

		try {
			this.kafkaStatus.consumer = EKafkaStatus.CONNECTING;
			await this.consumer.connect();
			this.kafkaStatus.consumer = EKafkaStatus.CONNECTED;
			this.topicHandlers.map((m) => {
				if (typeof m.topic == 'string') super.on(m.topic, m.handler);
			});
			await this.subscribe(this.topicHandlers);
			await this.run();
		} catch (e) {
			this.kafkaStatus.consumer = EKafkaStatus.ERROR;
			this.logger.error(e);
			this.errorsCount++;
		}

		try {
			this.kafkaStatus.admin = EKafkaStatus.CONNECTING;
			await this.admin.connect();
			this.availableTopics = await this.admin.listTopics();
			this.logger.debug('Available topics: ' + v(this.availableTopics));
			this.kafkaStatus.admin = EKafkaStatus.CONNECTED;
		} catch (e) {
			this.kafkaStatus.admin = EKafkaStatus.ERROR;
			this.logger.error(e);
			this.errorsCount++;
		}
	}

	listTopics() {
		return this.availableTopics;
	}

	/**
	 * Subscribe to
	 * @param topicHandlers Array of topic handlers
	 */
	async subscribe(topicHandlers: TKafkaTopicHandlers) {
		this.logger.debug(`Subscribing to array of topics: ${v((topicHandlers || []).map((m) => m.topic))}`);
		const consumerConnected = this.kafkaStatus.consumer == EKafkaStatus.CONNECTED;
		if (this.consumer) {
			try {
				if (consumerConnected) await this.consumer.stop();
				// filter out topics with empty name, and those that do not exist in this.topicHandlers array
				const handlers = topicHandlers.filter(
					(f) => !!f && this.topicHandlers.filter((f2) => f2.topic === f.topic).length != 0,
				);

				const existingTopics = (await this.admin.listTopics()) || [];
				this.logger.log(`Existing topics: ${v(existingTopics)}`);

				for (const handler of handlers) {
					this.logger.log(`Subscribing to topic: ${handler.topic}`);
					if (typeof handler.topic === 'string' && existingTopics?.includes(handler.topic)) {
						await this.consumer.subscribe({ topic: handler.topic, fromBeginning: handler.options?.fromBeginning });
						this.onSubscribeHandlers.forEach((f) => f(handler.topic));
					} else {
						this.logger.error(`Topic does not exist. Can not subscribe: ${handler.topic}`);
					}
				}
			} catch (e) {
				this.logger.error(`Subscribe error ${e}`);
				this.errorsCount++;
			} finally {
				if (consumerConnected) await this.run();
			}
			return true;
		} else {
			this.logger.error(`Can't subscribe to ${v(topicHandlers)} due to consumer not initialized`);
			return false;
		}
	}

	private handleMessage(payload: IMessagePayload) {
		/* Convert value buffer type to object type or string type */
		try {
			payload.message.value = JSON.parse(payload.message.value.toString());
		} catch (e) {
			payload.message.value = payload.message.value ? payload.message.value.toString() : null;
		}

		/* Convert key buffer type to object type or string type: */
		try {
			payload.message.key = JSON.parse(payload.message.key.toString());
		} catch (e) {
			payload.message.key = payload.message.key ? payload.message.key.toString() : null;
		}

		this.logger.verbose('Message: ' + keyValue(p(payload, ['topic', 'message.attributes'])));

		this.emit(payload.topic.toString(), payload);
	}

	/**
	 * Sends a message to specified Kafka topic
	 * @param topic Topic name
	 * @param message Message
	 */
	async send(topic: string, message: KafkaMessageExt) {
		message.key = message.key ? Buffer.from(JSON.stringify(message.key)) : null;
		message.value = Buffer.from(JSON.stringify(message?.value));
		message.headers = { ...message.headers };

		const record: ProducerRecord = {
			topic,
			messages: [message],
		};
		await this.producer.send(record);
		return message;
	}

	/* Modification of standard emitter to allow user to subscribe to all events emitted by subscribing to "*" */
	emit(topic: string | symbol, ...args: IMessagePayload[]) {
		super.emit('*', ...args);
		return super.emit(topic, ...args) || super.emit('', ...args);
	}

	/* Modification of standard subscriber to allow user to subscribe to kafka topic based on event name */
	on(topic: string | symbol, handler: (payload: IMessagePayload) => void, options?: IKafkaTopicConsumerOptions): this {
		this.logger.debug('Subscribing to event: ' + String(topic));
		super.on(topic, handler);
		if (typeof topic == 'string') {
			const topicHandler = { topic, handler, options };
			this.subscribe([topicHandler]).catch((e) => this.logger.error('Subscribe:' + e));
			this.topicHandlers.push(topicHandler);
		}
		return this;
	}

	onSubscribe(cb: TOnSubscribeHandler) {
		this.onSubscribeHandlers.push(cb);
	}

	/**
	 *
	 * @return {boolean} Returns `true` is consumer and producer are connected, otherwise returns `false`
	 */
	isConnected(): boolean {
		return this.kafkaStatus.consumer == EKafkaStatus.CONNECTED && this.kafkaStatus.producer == EKafkaStatus.CONNECTED;
	}

	/**
	 * Status reporting method for @xorde-labs/nestjs-status-module
	 */
	getStatus() {
		const status = this.isConnected()
			? 'OPERATIONAL'
			: this.kafkaStatus.consumer == EKafkaStatus.ERROR || this.kafkaStatus.producer == EKafkaStatus.ERROR
			? 'FAILED'
			: 'INTERMEDIARY';
		return {
			status,
			errors: this.errorsCount,
			message: '',
		};
	}
}
