# Password Security

- **BCrypt (`BCryptPasswordEncoder(12)`)**: Automatically generates a unique cryptographic salt per password and applies adaptive key stretching (work factor `12` in runtime, `4` in fast unit tests).
- **Input Validation**: Passwords must be 8–72 characters and **at most 72 UTF-8 bytes** (the BCrypt limit), rejected explicitly rather than silently truncated.
- **No Plaintext Exposure**: `passwordHash` is never returned in any DTO, log, or audit record.
- **Change Password**: Requires `currentPassword`, rejects reuse of the current password, and increments `tokenVersion`.
