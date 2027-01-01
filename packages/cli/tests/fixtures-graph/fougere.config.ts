/** The whole topology statement — the stock frond answers from its own process. */
export default {
  processes: {
    stock: { url: 'http://reader:hidden@127.0.0.1:4100/rpc', fronds: ['stock'] },
  },
};
