import { ITransform } from './ITransform';

export interface ITopics {
	name: string;
	wildcard?: string;
	transforms?: ITransform[];
}
