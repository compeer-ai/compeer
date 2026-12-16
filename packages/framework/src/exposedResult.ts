export type ExposedResult<T, E> =
  | [value: T, error: null]
  | [value: null, error: { status: number; error: E }];

function ok<T>(value: T): ExposedResult<T, never> {
  return [value, null];
}

function errorWithStatus(status: number) {
  return function <E>(error: E): ExposedResult<never, E> {
    return [null, { status, error }];
  };
}

export const exposedResult = {
  ok,
  badRequest: errorWithStatus(400),
  unauthorized: errorWithStatus(401),
  paymentRequired: errorWithStatus(402),
  forbidden: errorWithStatus(403),
  notFound: errorWithStatus(404),
  methodNotAllowed: errorWithStatus(405),
  notAcceptable: errorWithStatus(406),
  proxyAuthenticationRequired: errorWithStatus(407),
  requestTimeout: errorWithStatus(408),
  conflict: errorWithStatus(409),
  gone: errorWithStatus(410),
  lengthRequired: errorWithStatus(411),
  preconditionFailed: errorWithStatus(412),
  contentTooLarge: errorWithStatus(413),
  uriTooLong: errorWithStatus(414),
  unsupportedMediaType: errorWithStatus(415),
  rangeNotSatisfiable: errorWithStatus(416),
  expectationFailed: errorWithStatus(417),
  imATeapot: errorWithStatus(418),
  misdirectedRequest: errorWithStatus(421),
  unprocessableContent: errorWithStatus(422),
  locked: errorWithStatus(423),
  failedDependency: errorWithStatus(424),
  tooEarly: errorWithStatus(425),
  upgradeRequired: errorWithStatus(426),
  preconditionRequired: errorWithStatus(428),
  tooManyRequests: errorWithStatus(429),
  requestHeaderFieldsTooLarge: errorWithStatus(431),
  unavailableForLegalReasons: errorWithStatus(451),
  internalServerError: errorWithStatus(500),
  notImplemented: errorWithStatus(501),
  badGateway: errorWithStatus(502),
  serviceUnavailable: errorWithStatus(503),
  gatewayTimeout: errorWithStatus(504),
  httpVersionNotSupported: errorWithStatus(505),
  variantAlsoNegotiates: errorWithStatus(506),
  insufficientStorage: errorWithStatus(507),
  loopDetected: errorWithStatus(508),
  notExtended: errorWithStatus(510),
  networkAuthenticationRequired: errorWithStatus(511),
};
