# @compeer-ai/services

Prebuilt services for `@compeer-ai/framework`.

```ts
import { inMemoryCacheService } from "@compeer-ai/services";
```

## Cache

`inMemoryCacheService` implements the framework `cacheInterface` with an
in-memory `Map`. Pass it as `cache` to `createService` or
`createExposedService`.
