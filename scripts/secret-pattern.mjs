export const secretPattern =
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bgithub_pat_[A-Za-z0-9_]{30,}\b|\bgh[pousr]_[A-Za-z0-9]{30,}\b|\bAKIA[A-Z0-9]{16}\b|\bsk-proj-[A-Za-z0-9_-]{30,}\b|\b\d{6,12}:[A-Za-z0-9_-]{30,}\b/;
