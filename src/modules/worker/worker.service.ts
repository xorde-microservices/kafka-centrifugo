/**
 * @format
 * Copyright (C) Xorde Technologies
 * All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Xander Tovski, 2019-2020
 * Written by Alexander Mochkin, 2022
 **/

import { Injectable } from '@nestjs/common';
import { BaseService } from '../../common/base.service';
import { CentrifugoService } from '../centrifugo/centrifugo.service';
import { IMessagePayload, KafkaService } from '../kafka';
import { v } from '@xorde-labs/log-utils';
import { workerConfig } from './config/config';
import { TopicsManager } from './classes/TopicsManager';

@Injectable()
export class WorkerService extends BaseService {
	config = workerConfig().worker;
	topics: TopicsManager;

	constructor(private readonly kafka: KafkaService, private readonly centrifugo: CentrifugoService) {
		super();

	}

	async onModuleInit() {
		this.logger.log('Initializing worker service');

		this.topics = new TopicsManager(this.config.topics, this.kafka.listTopics());

		this.kafka.on('*', async (payload) => {
			const { topic: channel, message } = payload;
			const { key, value } = message;
			const data = { key, value: value.toString() };
			this.logger.debug(`Received message from ${channel}: ${v(data)}`);
			await this.centrifugo.publish({ channel, data });
		});
	}

	/**
	 * Assigns a transform to a topic
	 * @param topics
	 * @param transforms
	 */
	configureTopics(topics: string[]) {
		// this.topics = topics.map((topic) => {
		// 	const transform = transforms.find((t) => matchWildcard(topic, t.wildcard));
		// 	return { name: topic, transform };
		// });


		this.logger.log(`Configured topics: ${v(this.topics)}`);
	}

	processMessage(message: IMessagePayload) {

	}
}
