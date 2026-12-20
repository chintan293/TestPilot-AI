import dns from "node:dns/promises";
import net from "node:net";
import ipaddr from "ipaddr.js";

function isPublicIp(address) {
  try {
    const parsed = ipaddr.parse(address);

    // Only globally routable unicast addresses are accepted.
    return parsed.range() === "unicast";
  } catch {
    return false;
  }
}

export async function validatePublicHostname(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, "");

  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host === "metadata.google.internal"
  ) {
    throw new Error("Local and internal hostnames are blocked.");
  }

  if (net.isIP(host)) {
    if (!isPublicIp(host)) {
      throw new Error("Private or reserved IP address blocked.");
    }

    return true;
  }

  let addresses;

  try {
    addresses = await dns.lookup(host, {
      all: true,
      verbatim: true
    });
  } catch {
    throw new Error("Unable to resolve website hostname.");
  }

  if (
    addresses.length === 0 ||
    addresses.some((entry) => !isPublicIp(entry.address))
  ) {
    throw new Error("Website resolves to a private or reserved IP.");
  }

  return true;
}

export async function validateBrowserRequest(
  requestUrl,
  allowedOrigin
) {
  let url;

  try {
    url = new URL(requestUrl);
  } catch {
    throw new Error("Invalid browser request URL.");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Unsupported request protocol.");
  }

  if (url.origin !== allowedOrigin) {
    throw new Error("External origin blocked.");
  }

  await validatePublicHostname(url.hostname);

  return true;
}