/**
 * @format
 * Copyright (C) Xorde Technologies
 * All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Xander Tovski, 2019-2020
 **/

import { Module } from '@nestjs/common';
import { CentrifugoService } from './centrifugo.service';
import { ConfigModule } from '@nestjs/config';
import { centrifugoEnvSchema } from './config/schema';
import { centrifugoConfig } from './config/config';

@Module({
	imports: [ConfigModule.forRoot({ validationSchema: centrifugoEnvSchema, isGlobal: true, load: [centrifugoConfig] })],
	providers: [CentrifugoService],
	exports: [CentrifugoService],
})
export class CentrifugoModule {}
