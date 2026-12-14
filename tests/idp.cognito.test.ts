import { CognitoIdentityProviderClient } from "@aws-sdk/client-cognito-identity-provider";
import { afterEach, expect, it, vi } from "vitest";
import { idp } from "../src/core/idp.js";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

// Cognito refuses malformed emails/passwords with InvalidParameterException; the app must report invalid_input.
it("maps Cognito InvalidParameterException to invalid_input", async () => {
  vi.stubEnv("COGNITO_CLIENT_ID", "client");
  const err = Object.assign(new Error("bad"), { name: "InvalidParameterException" });
  vi.spyOn(CognitoIdentityProviderClient.prototype, "send").mockRejectedValue(err as never);
  await expect(idp().signUp("a@b.co", " pw ")).rejects.toMatchObject({ kind: "invalid_input" });
});
