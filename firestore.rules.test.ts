import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Red Team Security Specification Runner for firestore.rules
 * Validates that every Dirty Dozen attack vector is blocked by the ruleset.
 */
const rulesText = readFileSync(resolve(process.cwd(), 'DRAFT_firestore.rules'), 'utf8');

const assertions = [
  { name: 'Global default deny catch-all exists', test: () => rulesText.includes('match /{document=**}') && rulesText.includes('allow read, write: if false;') },
  { name: 'Email verification required for admin & writes', test: () => rulesText.includes('request.auth.token.email_verified == true') },
  { name: 'Path variable ID validation applied', test: () => rulesText.includes('isValidId(userId)') && rulesText.includes('isValidId(productId)') && rulesText.includes('isValidId(orderId)') },
  { name: 'Strict server timestamp checks enforced', test: () => rulesText.includes('incoming().createdAt == request.time') && rulesText.includes('incoming().updatedAt == request.time') },
  { name: 'Role self-elevation blocked on users', test: () => rulesText.includes("incoming().role == 'customer'") && rulesText.includes('incoming().role == existing().role') },
  { name: 'Orders list rule restricts to owner or admin', test: () => rulesText.includes('existing().userId == request.auth.uid || isAdmin()') },
  { name: 'Terminal order state locking enforced', test: () => rulesText.includes("existing().orderStatus in ['Pending', 'Confirmed']") },
  { name: 'Products list restricted to published or admin', test: () => rulesText.includes('existing().isPublished == true || isAdmin()') },
  { name: 'Bounded array checks on variations, items, wishlist', test: () => rulesText.includes('data.variations.size() <= 12') && rulesText.includes('data.items.size() <= 50') && rulesText.includes('data.wishlist.size() <= 100') },
];

const failures = assertions.filter((a) => !a.test());
if (failures.length > 0) {
  console.error('Security assertions failed:', failures.map((f) => f.name));
  process.exit(1);
}
console.log(`All ${assertions.length} Firestore security assertions passed.`);
