import { UserController } from "../controllers/user.controllers.js";
import { UserRepository } from "../repositories/user.repositories.js";
import { UserService } from "../services/user.services.js";

export function createUserContainer() {

    const repository = new UserRepository();
    const service = new UserService(repository);
    const controller = new UserController(service);

    return {
        controller,
    };
}