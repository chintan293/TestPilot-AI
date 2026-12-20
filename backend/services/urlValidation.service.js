import dns from "node:dns/promises";
import net from "node:net";

function isPrivateIPv4(ip) {
    const parts = ip.split(".").map(Number);

    if(parts.length !== 4 || parts.some((part) => part < 0 || part > 255)) {
        return true;
    }

    const [a, b] = parts;

    return (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 100 && b >= 64 && b <= 127) ||
        a >= 224
    );
}

function isPrivateIPv6(ip) {
    const value = ip.toLowerCase().split("%")[0];

  return (
    value === "::" ||
    value === "::1" ||
    value.startsWith("fc") ||
    value.startsWith("fd") ||
    /^fe[89ab]/.test(value) ||
    value.startsWith("ff") ||
    value.startsWith("::ffff:127.") ||
    value.startsWith("::ffff:10.") ||
    value.startsWith("::ffff:192.168.")
  );
}

function isPublicIp(ip) {
  const version = net.isIP(ip);

  if (version === 4) return !isPrivateIPv4(ip);
  if (version === 6) return !isPrivateIPv6(ip);

  return false;
}

export async function validateWebsiteUrl(input) {
  if (typeof input !== "string" || !input.trim()) {
    throw new Error("Please provide a website URL.");
  }

  let url;

  try {
    url = new URL(input.trim());
  } catch {
    throw new Error("Please enter a valid URL, including https:// or http://.");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only HTTP and HTTPS websites are supported.");
  }

  if (url.username || url.password) {
    throw new Error("URLs containing login credentials are not allowed.");
  }

  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");

  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname === "metadata.google.internal"
  ) {
    throw new Error("Local and internal network addresses are not allowed.");
  }

  // If the hostname is already an IP address, check it directly.
  if (net.isIP(hostname)) {
    if (!isPublicIp(hostname)) {
      throw new Error("Private or reserved IP addresses are not allowed.");
    }
  } else {
    let addresses;

    try {
      addresses = await dns.lookup(hostname, { all: true, verbatim: true });
    } catch {
      throw new Error("The website hostname could not be resolved.");
    }

    if (
      addresses.length === 0 ||
      addresses.some((entry) => !isPublicIp(entry.address))
    ) {
      throw new Error("The website resolves to a private or reserved address.");
    }
  }

  url.hash = "";

  return url.toString();
}