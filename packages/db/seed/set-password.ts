// Sets a staff member's password (managers sign in at /manage/signin with email + password).
// Usage: npm run staff:password -- manager@demo.local "a long password"
import { getPrisma } from "../src/index.ts";
import { hashPassword } from "../src/password.ts";

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 10) {
  console.error('Usage: npm run staff:password -- <email> "<password, at least 10 characters>"');
  process.exit(1);
}
const prisma = getPrisma();
const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
if (!user || (user.role !== "manager" && user.role !== "admin")) {
  console.error(`No manager or admin with email ${email}.`);
  process.exit(1);
}
await prisma.user.update({ where: { id: user.id }, data: { passwordHash: hashPassword(password) } });
console.log(`Password set for ${email}.`);
await prisma.$disconnect();
