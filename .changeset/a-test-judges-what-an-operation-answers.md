---
'@fougere/testing': patch
---

Under `testApp()`, every answer is judged by the fields its operation declares, and one that breaks a bound fails the call: `[output] 'product.find' answers what Product forbids: price: -20 is less than 0.` A test that passed on such an answer now fails.
