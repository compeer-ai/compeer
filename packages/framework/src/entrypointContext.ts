type LayerContext<L> = L extends (...args: never[]) => unknown
  ? Parameters<L> extends [infer _Input, infer Context]
    ? Context
    : never
  : never;

type ServiceContext<S> = {
  [K in keyof S]: LayerContext<S[K]>;
}[keyof S];

type ContextUnion<S> = {
  [K in keyof S]: ServiceContext<S[K]>;
}[keyof S];

type UnionToIntersection<U> = (
  U extends unknown ? (value: U) => void : never
) extends (value: infer I) => void
  ? I
  : never;

type RequiredContext<S> = UnionToIntersection<ContextUnion<S>>;

export type EntrypointOptions<S, Source> = [ContextUnion<S>] extends [never]
  ? [options?: { context?: (source: Source) => unknown | Promise<unknown> }]
  : [
      options: {
        context: (
          source: Source,
        ) => RequiredContext<S> | Promise<RequiredContext<S>>;
      },
    ];
