import * as Joi from 'joi';
import { workerDefaults } from './defaults';

export const workerConfigSchema = {
	WORKER_TOPICS: Joi.string().required(),
	WORKER_TRANSFORMS: Joi.string().allow(''),
	WORKER_INTERVALS: Joi.string().required(),
};

export const workerEnvSchema = Joi.object(workerConfigSchema);
