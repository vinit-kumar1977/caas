import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { errorHandler } from "../../src/common/errors/error-handler.errors.js";
import { requestMetaMiddleware } from "../../src/common/middlewares/request-meta.middlewares.js";
import { FeatureCatalogController } from "../../src/features/modules/controllers/feature-catalog.controllers.js";
import { ModuleController } from "../../src/features/modules/controllers/module.controllers.js";
import { ProductModuleController } from "../../src/features/products/controllers/product-module.controllers.js";
import { ProductController } from "../../src/features/products/controllers/product.controllers.js";

const pagination = {
  totalRecord: 1,
  totalPage: 1,
  currentPage: 1,
  perPage: 10,
  nextPage: false,
  prevPage: false,
};

function createApp() {
  const product = { id: "product-1", name: "Core" };
  const productModules = [{ id: "product-module-1" }];
  const module = { id: "module-1", name: "Billing" };
  const moduleFeatures = [{ id: "module-feature-1" }];
  const featureCatalog = { id: "feature-1", name: "Audit log" };

  const productService = {
    create: vi.fn().mockResolvedValue(product),
    getAllProducts: vi.fn().mockResolvedValue({ data: [product], pagination }),
    getAllProductsList: vi.fn().mockResolvedValue({ data: [product], pagination }),
    getProductDetail: vi.fn().mockResolvedValue(product),
    update: vi.fn().mockResolvedValue(product),
    delete: vi.fn().mockResolvedValue(undefined),
  };
  const productModuleService = {
    createProductModule: vi.fn().mockResolvedValue(productModules),
    getProductModule: vi.fn().mockResolvedValue(productModules),
    updateProductModule: vi.fn().mockResolvedValue(productModules),
  };
  const moduleService = {
    createModule: vi.fn().mockResolvedValue(module),
    getAllModules: vi.fn().mockResolvedValue({ data: [module], pagination }),
    getAllProductsList: vi.fn().mockResolvedValue({ data: [module], pagination }),
    getModuleById: vi.fn().mockResolvedValue(module),
    update: vi.fn().mockResolvedValue(module),
    delete: vi.fn().mockResolvedValue(undefined),
    createModuleFeature: vi.fn().mockResolvedValue(moduleFeatures),
    getModuleFeaturesByModuleId: vi.fn().mockResolvedValue(moduleFeatures),
    updateModuleFeature: vi.fn().mockResolvedValue(moduleFeatures),
  };
  const featureCatalogService = {
    createFeatureCatalog: vi.fn().mockResolvedValue(featureCatalog),
    getAllFeatureCatalogs: vi.fn().mockResolvedValue({ data: [featureCatalog], pagination }),
    getAllFeatureCatalogsList: vi.fn().mockResolvedValue({ data: [featureCatalog], pagination }),
    getFeatureCatalogById: vi.fn().mockResolvedValue(featureCatalog),
    update: vi.fn().mockResolvedValue(featureCatalog),
    delete: vi.fn().mockResolvedValue(undefined),
  };

  const app = express();
  app.use(express.json());
  app.use(requestMetaMiddleware);

  const productController = new ProductController(productService as never);
  app.post("/products", productController.createProduct);
  app.get("/products", productController.getAllProducts);
  app.get("/products/list", productController.getAllProductsList);
  app.get("/products/:id", productController.getProductDetail);
  app.put("/products/:id", productController.updateProduct);
  app.delete("/products/:id", productController.deleteProduct);

  const productModuleController = new ProductModuleController(productModuleService as never);
  app.post("/products/:id/modules", productModuleController.createProductModule);
  app.get("/products/:id/modules", productModuleController.getProductModules);
  app.put("/products/:id/modules", productModuleController.updateProductModule);

  const moduleController = new ModuleController(moduleService as never);
  app.post("/modules", moduleController.createModule);
  app.get("/modules", moduleController.getAllModules);
  app.get("/modules/list", moduleController.getAllModulesList);
  app.get("/modules/:id", moduleController.getModuleDetail);
  app.put("/modules/:id", moduleController.updateModule);
  app.delete("/modules/:id", moduleController.deleteModule);
  app.post("/modules/:id/features", moduleController.createModuleFeature);
  app.get("/modules/:id/features", moduleController.getModuleFeaturesByModuleId);
  app.put("/modules/:id/features", moduleController.updateModuleFeature);

  const featureCatalogController = new FeatureCatalogController(featureCatalogService as never);
  app.post("/feature-catalogs", featureCatalogController.createFeatureCatalog);
  app.get("/feature-catalogs", featureCatalogController.getAllFeatureCatalogs);
  app.get("/feature-catalogs/list", featureCatalogController.getAllFeatureCatalogsList);
  app.get("/feature-catalogs/:id", featureCatalogController.getFeatureCatalogDetail);
  app.put("/feature-catalogs/:id", featureCatalogController.updateFeatureCatalog);
  app.delete("/feature-catalogs/:id", featureCatalogController.deleteFeatureCatalog);
  app.use(errorHandler);

  return {
    app,
    services: {
      productService,
      productModuleService,
      moduleService,
      featureCatalogService,
    },
  };
}

describe("Feature controllers HTTP behavior", () => {
  it("serves all product endpoints with their expected service arguments", async () => {
    const { app, services } = createApp();
    const createBody = { code: "core", name: "Core", subDomain: "core" };
    const updateBody = { name: "Updated" };

    expect((await request(app).post("/products").send(createBody)).status).toBe(201);
    expect((await request(app).get("/products?search=core")).status).toBe(200);
    expect((await request(app).get("/products/list")).status).toBe(200);
    expect((await request(app).get("/products/product-1")).status).toBe(200);
    expect((await request(app).put("/products/product-1").send(updateBody)).status).toBe(200);
    expect((await request(app).delete("/products/product-1")).status).toBe(200);

    expect(services.productService.create).toHaveBeenCalledWith(createBody);
    expect(services.productService.getProductDetail).toHaveBeenCalledWith("product-1");
    expect(services.productService.update).toHaveBeenCalledWith(updateBody, "product-1");
    expect(services.productService.delete).toHaveBeenCalledWith("product-1");
    expect(services.productService.getAllProducts).toHaveBeenCalled();
    expect(services.productService.getAllProductsList).toHaveBeenCalled();
  });

  it("serves product-module association endpoints", async () => {
    const { app, services } = createApp();
    const body = { moduleIds: ["module-1"] };

    expect((await request(app).post("/products/product-1/modules").send(body)).status).toBe(201);
    expect((await request(app).get("/products/product-1/modules")).status).toBe(200);
    expect((await request(app).put("/products/product-1/modules").send(body)).status).toBe(200);

    expect(services.productModuleService.createProductModule).toHaveBeenCalledWith("product-1", body);
    expect(services.productModuleService.getProductModule).toHaveBeenCalledWith("product-1");
    expect(services.productModuleService.updateProductModule).toHaveBeenCalledWith("product-1", body);
  });

  it("serves module CRUD, list, and feature-association endpoints", async () => {
    const { app, services } = createApp();
    const createBody = { name: "Billing", routeKey: "billing" };
    const updateBody = { name: "Updated billing" };
    const featureBody = { featureIds: ["feature-1"] };

    expect((await request(app).post("/modules").send(createBody)).status).toBe(201);
    expect((await request(app).get("/modules?search=billing")).status).toBe(200);
    expect((await request(app).get("/modules/list")).status).toBe(200);
    expect((await request(app).get("/modules/module-1")).status).toBe(200);
    expect((await request(app).put("/modules/module-1").send(updateBody)).status).toBe(200);
    expect((await request(app).delete("/modules/module-1")).status).toBe(200);
    expect((await request(app).post("/modules/module-1/features").send(featureBody)).status).toBe(201);
    expect((await request(app).get("/modules/module-1/features")).status).toBe(200);
    expect((await request(app).put("/modules/module-1/features").send(featureBody)).status).toBe(200);

    expect(services.moduleService.createModule).toHaveBeenCalledWith(createBody);
    expect(services.moduleService.getModuleById).toHaveBeenCalledWith("module-1");
    expect(services.moduleService.update).toHaveBeenCalledWith(updateBody, "module-1");
    expect(services.moduleService.createModuleFeature).toHaveBeenCalledWith("module-1", featureBody.featureIds);
    expect(services.moduleService.getModuleFeaturesByModuleId).toHaveBeenCalledWith("module-1");
    expect(services.moduleService.updateModuleFeature).toHaveBeenCalledWith("module-1", featureBody.featureIds);
  });

  it("serves feature-catalog CRUD and list endpoints", async () => {
    const { app, services } = createApp();
    const createBody = { name: "Audit log", featureType: "boolean", features: {} };
    const updateBody = { name: "Updated audit log" };

    expect((await request(app).post("/feature-catalogs").send(createBody)).status).toBe(201);
    expect((await request(app).get("/feature-catalogs?search=audit")).status).toBe(200);
    expect((await request(app).get("/feature-catalogs/list")).status).toBe(200);
    expect((await request(app).get("/feature-catalogs/feature-1")).status).toBe(200);
    expect((await request(app).put("/feature-catalogs/feature-1").send(updateBody)).status).toBe(200);
    expect((await request(app).delete("/feature-catalogs/feature-1")).status).toBe(200);

    expect(services.featureCatalogService.createFeatureCatalog).toHaveBeenCalledWith(createBody);
    expect(services.featureCatalogService.getFeatureCatalogById).toHaveBeenCalledWith("feature-1");
    expect(services.featureCatalogService.update).toHaveBeenCalledWith(updateBody, "feature-1");
    expect(services.featureCatalogService.delete).toHaveBeenCalledWith("feature-1");
    expect(services.featureCatalogService.getAllFeatureCatalogs).toHaveBeenCalled();
    expect(services.featureCatalogService.getAllFeatureCatalogsList).toHaveBeenCalled();
  });
});
