/**
 * @format
 * Copyright (C) Xorde Technologies
 * All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Xander Tovski, 2019-*
 **/

import * as dotenv from 'dotenv';
dotenv.config();

import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app/app.module';
import { SwaggerModule } from '@nestjs/swagger';
import { loggerLevel } from './utils/loggerLevel';
import { toLocalhost } from './utils/toLocalhost';
import { appConfig, appSwaggerConfig } from './app/config/config';

const bootstrapLogger = new Logger('Bootstrap');

async function appBootstrap() {
	const logLevel = process.env.LOG_LEVEL ?? 'log';
	const app = await NestFactory.create(AppModule, {
		logger: loggerLevel(logLevel),
	});

	bootstrapLogger.log(`Logging level: ${logLevel}`);

	app.setGlobalPrefix(appConfig().app.prefix);
	app.enableCors({ origin: appConfig().app.cors });

	bootstrapLogger.log(`CORS Origin: ${appConfig().app.cors}`);

	if (appSwaggerConfig().swagger.enable) {
		const document = SwaggerModule.createDocument(app, appSwaggerConfig().swagger.options);
		SwaggerModule.setup(appSwaggerConfig().swagger.path, app, document);
	}

	bootstrapLogger.debug(`Port: ${appConfig().app.port}`);

	await app.listen(appConfig().app.port);

	bootstrapLogger.log(`App: ${toLocalhost(await app.getUrl())}`);
	if (appSwaggerConfig().swagger.enable) {
		bootstrapLogger.log(`Swagger: ${toLocalhost(await app.getUrl()) + appSwaggerConfig().swagger.path}`);
	}

	bootstrapLogger.log(`API Key: ${appConfig().app.apikey}`);
}

appBootstrap().then(() => bootstrapLogger.log('Initialized'));
