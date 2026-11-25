// The shipped build's stand-in for mock.ts (vite.config.ts alias): the app carries no test data.
// ?mock=1 then answers like a missing backend. The real mock is built only by the harness.
import { ApiError, type RawTransport, type Transport } from './api'

export const mockTransport: Transport = async () => {
  throw new ApiError(404, 'Mock data is only in the test harness.', 'not_found')
}
export const mockRaw: RawTransport = async () => {
  throw new ApiError(404, 'Mock data is only in the test harness.', 'not_found')
}
