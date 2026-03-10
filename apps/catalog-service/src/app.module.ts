import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { HealthController } from './health.controller';
import { catalogServiceEnv } from './env';
import { KafkaModule } from './kafka/kafka.module';
import { ProductModule } from './product/product.module';

@Module({
  imports: [
    MongooseModule.forRoot(catalogServiceEnv.mongoUrl),
    KafkaModule,
    ProductModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
