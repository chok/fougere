import { Repository } from '@fougere/core';
import type { Create } from '@fougere/schema';
import type Coupon from '../entities/Coupon.js';
import CouponCard from '../entities/CouponCard.js';

/** A list that takes no option, and answers a view. */
export default class CouponHandler {
  constructor(private coupons: Repository<Coupon>) {}

  async list(): Promise<CouponCard[]> {
    return this.coupons.output(CouponCard).list();
  }

  async create(input: Create<Coupon>): Promise<Coupon> {
    return this.coupons.create(input);
  }
}
