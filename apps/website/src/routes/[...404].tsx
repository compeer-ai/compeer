import { httpStatus } from "@solidjs/web";

export default function NotFound() {
  httpStatus(404);
  return <main class="text-center mx-auto text-gray-700 p-4"></main>;
}
