const config = require('../config');

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Grand opening offers from the poster:
 *  - 20% OFF for first-time bookings
 *  - Book 2 hours & get 30 minutes FREE
 */
const calculatePrice = ({ paidMinutes, isFirstBooking }) => {
  const p = config.pricing;
  const baseAmount = round2((p.hourlyRate * paidMinutes) / 60);
  const offers = [];

  let discountAmount = 0;
  if (isFirstBooking) {
    discountAmount = round2((baseAmount * p.firstBookingDiscountPercent) / 100);
    offers.push(`${p.firstBookingDiscountPercent}% OFF - first-time booking`);
  }

  const bonusMinutes = paidMinutes >= p.bonusThresholdMinutes ? p.bonusMinutes : 0;
  if (bonusMinutes > 0) {
    offers.push(`${bonusMinutes} minutes FREE - booked ${p.bonusThresholdMinutes / 60}+ hours`);
  }

  return {
    hourlyRate: p.hourlyRate,
    paidMinutes,
    bonusMinutes,
    totalMinutes: paidMinutes + bonusMinutes,
    baseAmount,
    discountAmount,
    totalAmount: round2(baseAmount - discountAmount),
    offers,
  };
};

module.exports = { calculatePrice };
