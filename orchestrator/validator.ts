import { AgentInput, validateAgentInput } from '../contract';

export function validate(input: unknown): AgentInput {
  validateAgentInput(input);
  return input as AgentInput;
}
