import * as Joi from 'joi';
import { centrifugoDefaults } from './defaults';

export const centrifugoConfigSchema = {
	CENTRIFUGO_HOST: Joi.string().allow(''),
	CENTRIFUGO_APIKEY: Joi.string().allow(''),
	CENTRIFUGO_TIMEOUT: Joi.number().allow('').default(centrifugoDefaults.CENTRIFUGO_TIMEOUT),
	CENTRIFUGO_INTERVALS: Joi.string().allow('').default(centrifugoDefaults.CENTRIFUGO_INTERVALS),
};

export const centrifugoEnvSchema = Joi.object(centrifugoConfigSchema);
