import { EntityManager } from "typeorm";
import { AppError } from "../../../common/errors/app.errors.js";
import { handleServiceError } from "../../../common/errors/service-error-handler.errors.js";
import { FullQueryInterface } from "../../../common/schemas/query.schemas.js";
import { validateEnum } from "../../../common/utils/enum-validator.utils.js";
import { AppDataSource } from "../../../infrastructures/database/data-source.database.js";
import { Product } from "../entities/product.entities.js";
import { ProductStatus } from "../enums/product-status.enums.js";
import { productRepository, ProductRepository } from "../repositories/product.repositories.js";
import { ICreateProduct, IUpdateProduct } from "../validations/product.validations.js";

export class ProductService {
  constructor(private readonly repo: ProductRepository = productRepository) { }
  async create(productData: ICreateProduct): Promise<Product> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const existingProduct = await this.repo.findProductByCode(productData.code,manager);
        if (existingProduct) throw new AppError("Product code already exists.", 409);
        const existingProductSubDomain = await this.repo.findProductBySubDomain(productData.subDomain);
        if (existingProductSubDomain) throw new AppError("Product sub domain already exists.", 409);
        if (productData.status) validateEnum(productData.status, ProductStatus, "status");

        const product = this.repo.create(
          {
            code: productData.code.trim(),
            name: productData.name,
            subDomain: productData.subDomain.trim(),
            description: productData.description ?? null,
            logo: productData.logo,
            status: productData.status,
            isPublic: productData.isPublic,
            settings: productData.settings,
          },
          manager,
        );
        return await this.repo.save(product,manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getAllProducts(query: FullQueryInterface): Promise<Awaited<ReturnType<ProductRepository["findAllProducts"]>>> {
    try {
      return this.repo.findAllProducts(query);
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getAllProductsList(query: FullQueryInterface): Promise<Awaited<ReturnType<ProductRepository["findAllProductsList"]>>> {
    try {
      return this.repo.findAllProductsList(query);
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async getProductDetail(id: string): Promise<Product> {
    try {
        const product = await this.repo.findProductById(id);
        if (!product) throw new AppError("Product not found.", 409);
        return product
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async update(productData: IUpdateProduct, id: string): Promise<Product> {
    try {
      return await AppDataSource.transaction(async (manager: EntityManager) => {
        const product = await this.repo.findProductById(id,manager);
        if (!product) throw new AppError("Product not found.", 409);
        if (productData.status) validateEnum(productData.status, ProductStatus, "status");

        if (productData.name !== undefined) product.name = productData.name;
        if (productData.status !== undefined) product.status = productData.status;
        if (productData.logo !== undefined) product.logo = productData.logo;
        if (productData.isPublic !== undefined) product.isPublic = productData.isPublic;
        if (productData.settings !== undefined) product.settings = productData.settings;
        if (productData.description !== undefined) product.description = productData.description;

        return await this.repo.save(product,manager);
      });
    } catch (error) {
      throw handleServiceError(error);
    }
  }

  async delete(id: string): Promise<Awaited<ReturnType<ProductRepository["delete"]>>> {
    try {
        const product = await this.repo.findProductById(id);
        if (!product) throw new AppError("Product not found.", 409);
        return await this.repo.delete(id);
    } catch (error) {
      throw handleServiceError(error);
    }
  }
}

export const productService = new ProductService();