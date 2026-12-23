/** Thirty-seven orders, spread over the customers. */
export default Array.from({ length: 37 }, (_, index) => ({
  id: `order-${String(index + 1).padStart(2, '0')}`,
  reference: `CMD-${String(index + 1).padStart(4, '0')}`,
  customerId: `customer-${(index % 12) + 1}`,
  total: (index + 1) * 17.5,
  status: ['pending', 'paid', 'paid', 'shipped'][index % 4],
  tags: index % 3 ? ['web'] : ['web', 'gift'],
  ...(index % 4 ? {} : { note: 'Leave it at the door.' }),
}));
