/**
 * @format
 * Copyright (C) Xorde Technologies
 * All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Xander Tovski, 2019-2020
 **/

export interface IWorkerConfigOptions {
	topics: string[];
	intervals?: number[];
}

interface IWorkerConfig {
	worker: IWorkerConfigOptions;
}

export const workerConfig = (): IWorkerConfig => ({
	worker: {
		topics: process.env.WORKER_TOPICS?.split(',') || [],
		intervals: process.env.WORKER_INTERVALS?.split(',').map((m) => Number(m)) || [],
	},
});
