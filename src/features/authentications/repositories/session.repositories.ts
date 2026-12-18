import {EntityManager, Repository } from "typeorm";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { PasswordCredential } from "../../users/entities/password-credential.entities.js";
import { Session } from "inspector/promises";

export class SessionRepository {

    private getUserRepo(manager?: EntityManager): Repository<Session> {
        return manager ? manager.getRepository(Session) : AppDataSource.getRepository(Session);
    }
    private getPasswordRepo(manager?: EntityManager): Repository<PasswordCredential> {
        return manager ? manager.getRepository(PasswordCredential) : AppDataSource.getRepository(PasswordCredential);
    }

}

export const sessionRepository = new SessionRepository();