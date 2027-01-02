# schema - the two kinds of card

| Type | Folder | Must carry |
|---|---|---|
| `object` | `objects/` | what it is, why this shape, shape with citations, connected to, if you change this, see |
| `process` | `processes/` | the movement, why this shape, numbered steps with citations, if you change this, see |

- Frontmatter: `type`, `description`, `universe` (objects), `status`; processes also carry `consumes` and `produces` as paths to object cards.
- **Hits** are first-order only. **Does not hit** names the part people would wrongly expect to be affected.
- File names are kebab-case. Paths in citations start at the repository root.
- Behaviour is described in the README and reasons in the CHANGELOG. A card links there instead of copying.
