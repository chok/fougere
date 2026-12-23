import Coupon from './Coupon.js';

/** What the list answers: less than a coupon holds. */
export default class CouponCard extends Coupon.pick('id', 'code') {}
