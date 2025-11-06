# Development Stack

To minimize efforts for developers to set up the development environment, we use Docker Compose to orchestrate the development stack.

The development stack consists of the following Docker containers:
- [provectuslabs/kafka-ui](https://hub.docker.com/r/provectuslabs/kafka-ui) - Kafka Admin Web App
- [centrifugo/centrifugo](https://hub.docker.com/r/centrifugo/centrifugo) - Centrifugo Websocket Server
- [confluentinc/cp-zookeeper](https://hub.docker.com/r/confluentinc/cp-zookeeper) - Kafka Zookeeper
- [confluentinc/cp-kafka](https://hub.docker.com/r/confluentinc/cp-kafka) - Kafka Brokers (Broker 0 and Broker 1)

## Network Diagram

```mermaid
flowchart LR
    admin --> kafka-admin(Kafka Admin Web App)
    admin -->|Centrifugo Embedded Admin Panel| centrifugo
    subgraph "Development Stack (Docker Internal Network)"
        kafka-admin <--> kafka(Kafka Brokers Cluster)
        zookeeper(Kafka Zookeper) <--> kafka
        centrifugo(Centrifugo Server)
    end
    kafka <--> dev
    centrifugo <--> dev
```

## Configuration

The development stack is configured using the following environment variables:
```ini
### Centrifugo Configuration:
CENTRIFUGO_PORT=<number>
### Kafka Web Admin Configuration:
KAFKA_ADMIN_USER=<string>
KAFKA_ADMIN_PASSWORD=<string>
KAFKA_ADMIN_PORT=<number>
### Kafka Configuration:
KAFKA_ZOOKEEPER_PORT=<number>
KAFKA_BROKER_0_PORT=<number>
KAFKA_BROKER_1_PORT=<number>
```

## Quick Start

### Start

```bash
yarn run devstack:up # or npm run devstack:up
```

### Stop

```bash
yarn run devstack:down # or npm run devstack:down
```

## Usage

1. Open http://localhost:8080 to access the Kafka Admin Web App.
   1. **Note:** Make sure the port number is correct. It is configured using the `KAFKA_ADMIN_PORT` environment variable. 
2. Create a topic named `test.ticker` with 1 partition and 1 replica
3. Create a topic named `test.balance` with 1 partition and 1 replica