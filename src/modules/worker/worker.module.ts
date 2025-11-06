/**
 * @format
 * Copyright (C) Xorde Technologies
 * All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Xander Tovski, 2019-2020
 **/

import { Module } from '@nestjs/common';
import { CentrifugoModule } from '../centrifugo/centrifugo.module';
import { WorkerService } from './worker.service';
import { ConfigModule } from '@nestjs/config';
import { statusEnvSchema } from '../status/config/schema';
import { statusConfig } from '../status/config/config';
import { KafkaModule } from '../kafka';

@Module({
	imports: [
		ConfigModule.forRoot({ validationSchema: statusEnvSchema, isGlobal: true, load: [statusConfig] }),
		CentrifugoModule,
		KafkaModule,
	],
	providers: [WorkerService],
	exports: [WorkerService],
})
export class WorkerModule {}
