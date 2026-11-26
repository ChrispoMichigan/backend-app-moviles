import { PrismaMariaDb } from '@prisma/adapter-mariadb';

import { env } from '../config/env';
import { PrismaClient } from '../generated/prisma/client';

// allowPublicKeyRetrieval: el server usa caching_sha2_password (default en MySQL 8+)
// y la conexion no es TLS, asi que el driver necesita pedir la llave RSA para el handshake.
const adapter = new PrismaMariaDb({ ...env.database, allowPublicKeyRetrieval: true });

export const prisma = new PrismaClient({ adapter });
