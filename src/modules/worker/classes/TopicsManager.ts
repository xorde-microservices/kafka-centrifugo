import { ITopics } from '../interfaces/ITopics';

export class TopicsManager {
	topics: ITopics[];

	constructor(configTopics: string[], availableTopics: string[]) {
		this.topics = this.parseConfigArray(configTopics);
	}

	parseConfigArray(config: string[]): ITopics[] {
		return config.map((topic) => {
			const [name, wildcard] = topic.split(':');
			return { name, wildcard };
		});
	}
}
