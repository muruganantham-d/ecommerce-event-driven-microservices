/* eslint-disable @typescript-eslint/consistent-type-imports */
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type CatalogProductCreatedEvent,
  type CatalogProductDeletedEvent,
  type CatalogProductSnapshot,
  type CatalogProductUpdatedEvent,
} from '@contracts/index';
import { randomUUID } from 'crypto';
import { InjectModel } from '@nestjs/mongoose';
import { type Model, Types } from 'mongoose';

import { KafkaProducerService } from '../kafka/kafka-producer.service';
import type { CreateProductDto } from './dto/create-product.dto';
import type { UpdateProductDto } from './dto/update-product.dto';
import {
  type DeleteProductResponse,
  type ProductResponse,
} from './product.types';
import { Product, type ProductDocument } from './product.schema';

const CREATED_TOPIC = 'catalog.product.created.v1';
const UPDATED_TOPIC = 'catalog.product.updated.v1';
const DELETED_TOPIC = 'catalog.product.deleted.v1';

@Injectable()
export class ProductService {
  constructor(
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
    private readonly kafkaProducer: KafkaProducerService,
  ) {}

  async create(dto: CreateProductDto): Promise<ProductResponse> {
    const created = await this.productModel.create({
      name: dto.name,
      description: dto.description,
      price: dto.price,
      currency: dto.currency?.toUpperCase() ?? 'INR',
      brand: dto.brand,
      tags: dto.tags ?? [],
      isActive: dto.isActive ?? true,
    });

    const product = this.toProductResponse(created);
    await this.publishCreatedEvent(product);

    return product;
  }

  async list(): Promise<ProductResponse[]> {
    const products = await this.productModel.find().sort({ createdAt: -1 }).exec();
    return products.map((product) => this.toProductResponse(product));
  }

  async getById(id: string): Promise<ProductResponse> {
    this.assertValidObjectId(id);

    const product = await this.productModel.findById(id).exec();

    if (!product) {
      throw new NotFoundException('Product not found.');
    }

    return this.toProductResponse(product);
  }

  async update(id: string, dto: UpdateProductDto): Promise<ProductResponse> {
    this.assertValidObjectId(id);

    const updatedProduct = await this.productModel
      .findByIdAndUpdate(
        id,
        {
          ...dto,
          ...(dto.currency ? { currency: dto.currency.toUpperCase() } : {}),
        },
        {
          new: true,
          runValidators: true,
        },
      )
      .exec();

    if (!updatedProduct) {
      throw new NotFoundException('Product not found.');
    }

    const product = this.toProductResponse(updatedProduct);
    await this.publishUpdatedEvent(product);

    return product;
  }

  async remove(id: string): Promise<DeleteProductResponse> {
    this.assertValidObjectId(id);

    const deletedProduct = await this.productModel.findByIdAndDelete(id).exec();

    if (!deletedProduct) {
      throw new NotFoundException('Product not found.');
    }

    await this.publishDeletedEvent(id);

    return {
      deleted: true,
      productId: id,
    };
  }

  private assertValidObjectId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid product id.');
    }
  }

  private toProductResponse(product: ProductDocument): ProductResponse {
    return {
      id: product._id.toString(),
      name: product.name,
      description: product.description ?? undefined,
      price: product.price,
      currency: product.currency,
      brand: product.brand ?? undefined,
      tags: product.tags,
      isActive: product.isActive,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
    };
  }

  private toSnapshot(product: ProductResponse): CatalogProductSnapshot {
    return {
      productId: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      currency: product.currency,
      brand: product.brand,
      tags: product.tags,
      isActive: product.isActive,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }

  private async publishCreatedEvent(product: ProductResponse): Promise<void> {
    const event: CatalogProductCreatedEvent = {
      eventId: randomUUID(),
      occurredAt: new Date().toISOString(),
      eventType: CREATED_TOPIC,
      payload: {
        product: this.toSnapshot(product),
      },
    };

    await this.kafkaProducer.publish(event.eventType, product.id, event);
  }

  private async publishUpdatedEvent(product: ProductResponse): Promise<void> {
    const event: CatalogProductUpdatedEvent = {
      eventId: randomUUID(),
      occurredAt: new Date().toISOString(),
      eventType: UPDATED_TOPIC,
      payload: {
        product: this.toSnapshot(product),
      },
    };

    await this.kafkaProducer.publish(event.eventType, product.id, event);
  }

  private async publishDeletedEvent(productId: string): Promise<void> {
    const event: CatalogProductDeletedEvent = {
      eventId: randomUUID(),
      occurredAt: new Date().toISOString(),
      eventType: DELETED_TOPIC,
      payload: {
        productId,
      },
    };

    await this.kafkaProducer.publish(event.eventType, productId, event);
  }
}
