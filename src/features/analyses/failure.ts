/** Backend'in hata kodlarinin arayuzdeki karsiligi: ne oldu ve ne yapilmali. */
const FAILURES: Record<string, string> = {
  unreachable: 'The AI service could not be reached. Start it, then run the review again.',
  timeout: 'The model did not answer in time. Run the review again in a few minutes.',
  rate_limited: 'The model request limit was reached. Wait, then run the review again.',
  model_error: 'The model could not complete the review. Check the AI service log, then retry.',
  invalid_response: 'The AI service sent an unreadable answer. Check its log, then retry.',
  invalid_request: 'The AI service rejected the request. Check the backend log.',
  github_error: 'The changes could not be read from GitHub. Check the access token, then retry.',
}

export function describeFailure(code: string | null): string {
  return (code && FAILURES[code]) || 'Something went wrong on the server. Check the backend log.'
}
