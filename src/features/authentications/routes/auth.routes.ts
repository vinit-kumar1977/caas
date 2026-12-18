import { Router } from "express";
import { validateRequest } from "../../../common/middlewares/validations/validate-request.validations.js";
import { createAuthenticationContainer } from "../containers/auth.containers.js";
import { authenticationSchema } from "../validations/auth.validations.js";
const routes = Router();

const {controller} = createAuthenticationContainer();

routes.post("/login", validateRequest({body:authenticationSchema}), controller.login);

export default routes;