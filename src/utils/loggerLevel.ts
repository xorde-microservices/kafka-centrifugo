import { LogLevel } from '@nestjs/common/services/logger.service';

export type TLoggerLevel = 'error' | 'log' | 'warn' | 'verbose' | 'debug';

/** Returns an array of log levels for corresponding log level */
export const loggerLevel = (level: string | TLoggerLevel): LogLevel[] => {
	const levels: LogLevel[] = ['error', 'log', 'warn', 'verbose', 'debug'];
	if (!level) return levels;
	return levels.slice(
		Math.max(
			0,
			levels.findIndex((f) => f == level),
		),
	);
};
