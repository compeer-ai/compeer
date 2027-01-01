# @compeer-ai/schemas

Shared Valibot schemas for `@compeer-ai/core` and its systems.

```ts
import {
  NullSchema,
  UndefinedSchema,
  NumberSchema,
  StringSchema,
} from "@compeer-ai/schemas";
import * as v from "valibot";

v.is(NullSchema, data);
v.is(UndefinedSchema, data);
v.is(NumberSchema, data);
v.is(StringSchema, data);
```
