---
'@fougere/admin': minor
---

**The admin panel shows rows as one looks for them**, and still reads all of it off the code.

- The resources of a frond hang from its name, in the menu and on the home page, and the title says where you are: `Shop / Orders`.
- A list opens on the newest row, where there is a `created()`. A reference is filtered beside the search, and no longer sorts by a key nobody sees.
- A row opens on its name, whose it is, where it stands and how much; an action recalls them. The identifier is at the bottom, to copy.
- Rows are added from the row they belong to, and lead back to it. Those with no text of their own leave the menu: `hidden: false` puts them back.
- Names are plural, choices are in words, amounts line up, and a day has no hour.
- A form left with changes asks first, a phone shows whose each row is, and the dark theme is dark everywhere.

For whoever draws a field with `renderers`: what a resource shows is `resource.list` and `resource.page`, their columns under `all`, where it was `columns` and `details`.
