export type TKafkaTopicName = string;

export interface IKafkaTopic {
	name: TKafkaTopicName;
	subchannel?: string;
	userchannel?: string;
}

export type TKafkaTopics = IKafkaTopic[];
