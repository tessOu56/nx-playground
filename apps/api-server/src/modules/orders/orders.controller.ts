import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  beginIdempotentOrderCreate,
  finishIdempotentOrderCreate,
  markIdempotentReplay,
} from '@nx-playground/api-fixtures/write-path';
import type { Request, Response } from 'express';

import { AdminBearerGuard } from '../../guards/admin-bearer.guard';
import { TicketListResponse } from '../tickets/dto/ticket-list-response.dto';
import { TicketsService } from '../tickets/tickets.service';

import { CreateOrderDto } from './dto/create-order.dto';
import { OrderListResponse } from './dto/order-list-response.dto';
import { Order } from './entities/order.entity';
import { OrdersService } from './orders.service';

@Controller('orders')
@ApiTags('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly ticketsService: TicketsService
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create an order for an event' })
  @ApiResponse({ status: 201, type: Order })
  @ApiResponse({ status: 400, description: 'Invalid event or user' })
  async create(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Body() dto: CreateOrderDto
  ) {
    const gate = beginIdempotentOrderCreate<Order>(request);
    if (gate.kind === 'missing_key') {
      throw new BadRequestException(
        'IDEMPOTENCY_KEY_REQUIRED: Idempotency-Key header is required for order creation'
      );
    }
    if (gate.kind === 'conflict') {
      throw new ConflictException(
        'IDEMPOTENCY_KEY_REUSED: Idempotency-Key was already used with a different payload'
      );
    }
    if (gate.kind === 'replay') {
      markIdempotentReplay(response);
      response.status(gate.status);
      return gate.body;
    }

    const created = await this.ordersService.create(dto);
    finishIdempotentOrderCreate(request, response, 201, created);
    return created;
  }

  @Get()
  @ApiOperation({ summary: 'List orders' })
  @ApiQuery({ name: 'userId', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, type: OrderListResponse })
  async findAll(
    @Query('userId') userId?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ) {
    return this.ordersService.findAll({ userId, page, limit });
  }

  @Get(':id/tickets')
  @ApiOperation({ summary: 'List tickets issued for an order' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, type: TicketListResponse })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async listTickets(@Param('id') id: string) {
    return this.ticketsService.listByOrder(id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order by ID' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, type: Order })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async findOne(@Param('id') id: string) {
    return this.ordersService.findOne(id);
  }

  @Post(':id/confirm')
  @UseGuards(AdminBearerGuard)
  @ApiOperation({ summary: 'Confirm an order' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, type: Order })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async confirm(@Param('id') id: string) {
    return this.ordersService.confirm(id);
  }
}