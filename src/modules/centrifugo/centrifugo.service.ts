/**
 * @format
 * Copyright (C) Xorde Technologies
 * All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Xander Tovski, 2019-2020
 * Written by Alexander Mochkin, 2022
 **/

import { Injectable, Logger } from '@nestjs/common';
import { centrifugoConfig } from './config/config';
import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import { v } from '@xorde-labs/log-utils';

interface ServiceStats {
	events: number;
	rateEvents?: number;
	errors: number;
	rateErrors?: number;
	skipped: number;
	rateSkipped?: number;
	memory?: NodeJS.MemoryUsage;
}

@Injectable()
export class CentrifugoService {
	private readonly config = centrifugoConfig().centrifugo;
	private readonly logger = new Logger(this.constructor.name);
	private stats: ServiceStats = { events: 0, errors: 0, skipped: 0 };
	private channels: string[] = [];
	private lastIntervalMessage = [];
	private readonly intervals: number[] = [];

	constructor() {
		this.logger.log('Centrifugo host: ' + centrifugoConfig().centrifugo.host);
		this.intervals = this.config.intervals?.split(',').map((m) => Number(m));
		this.logger.log('Centrifugo intervals: ' + v(this.intervals));
	}

	async onModuleInit() {
		// setInterval(() => {
		// 	this.stats.memory = process.memoryUsage();
		// 	this.logger.log(j(this.stats));
		// }, 1000 * 60);
		//
		// this.kafka.on('*', (payload) => {
		//
		// 	this.intervals.forEach((e) => {
		// 		if (Date.now() - (this.lastIntervalMessage[channel]?.[e] || 0) > e) {
		// 			this.publish({ channel: channel + `@${e}`, data });
		// 			if (!this.lastIntervalMessage[channel]) {
		// 				this.lastIntervalMessage[channel] = [];
		// 			}
		// 			this.lastIntervalMessage[channel][e] = Date.now();
		// 		}
		// 	});
		//
		// 	this.publish({ channel, data });
		// });
	}

	public async publish(params: { channel: string; data: any }) {
		if (!this.channels.includes(params.channel)) {
			// this will fire log message as soon as a message is published in new channel
			this.logger.log(`Channel introduced ${params.channel}`);
			this.channels.push(params.channel);
		}
		const body = {
			method: 'publish',
			params,
		};

		return this._send(body);
	}

	public async _send(body: any): Promise<any> {
		this.stats.events++;
		const options: AxiosRequestConfig = {
			headers: {
				Authorization: `apikey ${centrifugoConfig().centrifugo.apiKey}`,
				'Content-Type': 'application/json',
			},
			timeout: centrifugoConfig().centrifugo.timeout,
		};

		await axios
			.post(centrifugoConfig().centrifugo.host, body, options)
			.catch((e) => {
				this.logger.error('Post error: ' + v(e));
			})
			.then((r: AxiosResponse) => {
				if (r?.data?.error) {
					this.stats.errors++;
					this.logger.error('Response error: ' + v(r.data));
				} else {
					return r;
				}
			});
	}
}
