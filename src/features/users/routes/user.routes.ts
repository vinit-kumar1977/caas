import { Router } from "express";
import { createUserContainer } from "../containers/user.containers.js";
import { createUserSchema, updateUserSchema } from "../validations/user.validations.js";
import { validateRequest } from "../../../common/middlewares/validations/validate-request.validations.js";
import { fullQuerySchema, IdSchema } from "../../../common/schemas/query.schemas.js";
import { requireSuperUser } from "../../../common/middlewares/auth.middlewares.js";


const routes = Router();

const {controller} = createUserContainer();

routes.use(requireSuperUser);
routes.post("/", validateRequest({body:createUserSchema}), controller.createUser);
routes.get("/",validateRequest({query:fullQuerySchema}),controller.getAllUsers);
routes.get("/list",validateRequest({query:fullQuerySchema}),controller.getAllUsersList);
routes.get('/:id',validateRequest({params:IdSchema}),controller.getUserDetail);
routes.put("/:id",validateRequest({body:updateUserSchema,params:IdSchema}),controller.updateUser);
routes.delete("/:id",validateRequest({params:IdSchema}),controller.deleteUser);

export default routes;