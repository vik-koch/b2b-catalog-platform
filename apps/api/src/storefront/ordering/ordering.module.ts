import { Module } from '@nestjs/common';

import { OrderingCoreModule } from '../../core/ordering/ordering-core.module';
import { AuditLogger } from '../../platform/audit/audit.logger';
import { SessionModule } from '../../platform/auth/session.module';
/** The cart's pricing, checkout and a customer's own orders. */
import { VisitorFilesModule } from '../../platform/visitor-files/visitor-files.module';
import { CartController } from './cart.controller';
import { CheckoutService } from './checkout.service';
import { CustomerOrdersService } from './customer-orders.service';
import { OrdersController } from './orders.controller';

@Module({
  imports: [SessionModule, OrderingCoreModule, VisitorFilesModule],
  controllers: [CartController, OrdersController],
  providers: [CheckoutService, CustomerOrdersService, AuditLogger],
})
export class OrderingModule {}
