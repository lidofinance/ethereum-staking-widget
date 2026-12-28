import type { FastifyReply, FastifyRequest } from 'fastify';

/** Fastify's own handler writes the whole URL, with its query, to the log. */
export const replyNotFound = (_req: FastifyRequest, reply: FastifyReply) =>
  reply.code(404).send({ message: 'Not found' });
