import { AuthenticationController } from "../controllers/auth.controllers.js";
import { AuthenticationRepository } from "../repositories/auth.repositories.js";
import { AuthenticationService } from "../services/auth.services.js";

export function createAuthenticationContainer() {

    const repository = new AuthenticationRepository();
    const service = new AuthenticationService(repository);
    const controller = new AuthenticationController(service);

    return {
        controller,
    };
}