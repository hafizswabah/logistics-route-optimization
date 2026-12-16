
import "dotenv/config";
import mongoose from "mongoose";
import assert from "node:assert/strict";

import Hub from "../src/models/Hub.model.js";
import Route from "../src/models/Route.model.js";
import Delivery from "../src/models/Delivery.model.js";

async function runDatabaseTests() {
  let hubA, hubB, route, delivery;

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("\n========== STAGE 2 DATABASE TESTS ==========\n");

    // 1. Ensure database indexes are initialized
    await Promise.all([
      Hub.init(),
      Route.init(),
      Delivery.init()
    ]);
    console.log("PASS: MongoDB indexes initialized");

    // 2. Create two hubs
    const suffix = Date.now().toString();

    hubA = await Hub.create({
      code: `HUB-A-${suffix}`,
      name: "Kochi Central Hub",
      city: "Kochi",
      location: {
        type: "Point",
        coordinates: [76.2673, 9.9312]
      }
    });

    hubB = await Hub.create({
      code: `HUB-B-${suffix}`,
      name: "Calicut Delivery Hub",
      city: "Kozhikode",
      location: {
        type: "Point",
        coordinates: [75.7804, 11.2588]
      }
    });

    assert.ok(hubA._id);
    assert.ok(hubB._id);
    assert.equal(hubA.isActive, true);

    console.log("PASS: Hub creation and default values");

    // 3. Create a route connecting the hubs
    route = await Route.create({
      sourceHub: hubA._id,
      destinationHub: hubB._id,
      distance: 180,
      travelTime: 240,
      fuelCost: 1500,
      trafficMultiplier: 1,
      isBlocked: false
    });

    assert.ok(route._id);
    assert.equal(route.trafficMultiplier, 1);
    assert.equal(route.isBlocked, false);

    console.log("PASS: Route creation and default values");

    // 4. Test route relationship
    const populatedRoute = await Route.findById(route._id)
      .populate("sourceHub")
      .populate("destinationHub");

    assert.equal(populatedRoute.sourceHub.code, hubA.code);
    assert.equal(populatedRoute.destinationHub.code, hubB.code);

    console.log("PASS: Route-to-Hub relationships");

    // 5. Create a delivery
    delivery = await Delivery.create({
      reference: `DELIVERY-${suffix}`,
      sourceHub: hubA._id,
      destinationHub: hubB._id
    });

    assert.equal(delivery.status, "PENDING");
    assert.equal(delivery.graphVersion, 0);

    console.log("PASS: Delivery creation and default status");

    // 6. Test delivery relationships
    const populatedDelivery = await Delivery.findById(delivery._id)
      .populate("sourceHub")
      .populate("destinationHub");

    assert.equal(populatedDelivery.sourceHub.code, hubA.code);
    assert.equal(populatedDelivery.destinationHub.code, hubB.code);

    console.log("PASS: Delivery-to-Hub relationships");

    // 7. Test invalid route data
    const invalidRoute = new Route({
      sourceHub: hubA._id,
      destinationHub: hubB._id,
      distance: -10,
      travelTime: 20,
      fuelCost: 100
    });

    await assert.rejects(() => invalidRoute.validate());

    console.log("PASS: Negative distance rejected");

    // 8. Test invalid delivery status
    const invalidDelivery = new Delivery({
      reference: `INVALID-${suffix}`,
      sourceHub: hubA._id,
      destinationHub: hubB._id,
      status: "INVALID_STATUS"
    });

    await assert.rejects(() => invalidDelivery.validate());

    console.log("PASS: Invalid delivery status rejected");

    // 9. Test unique hub code
    await assert.rejects(() =>
      Hub.create({
        code: hubA.code,
        name: "Duplicate Hub",
        city: "Kochi",
        location: {
          type: "Point",
          coordinates: [76.2673, 9.9312]
        }
      })
    );

    console.log("PASS: Duplicate hub code rejected");

    // 10. Test indexes
    const hubIndexes = await Hub.collection.indexes();
    const routeIndexes = await Route.collection.indexes();
    const deliveryIndexes = await Delivery.collection.indexes();

    assert.ok(hubIndexes.some(i => i.key.location === "2dsphere"));
    assert.ok(routeIndexes.some(i =>
      i.key.sourceHub === 1 && i.key.destinationHub === 1
    ));
    assert.ok(deliveryIndexes.some(i => i.key.reference === 1));

    console.log("PASS: Required MongoDB indexes verified");

    console.log("\n========== ALL DATABASE TESTS PASSED ==========\n");

  } catch (error) {
    console.error("\nDATABASE TEST FAILED:", error);
    process.exitCode = 1;

  } finally {
    // Remove only records created by this test
    if (delivery) await Delivery.deleteOne({ _id: delivery._id });
    if (route) await Route.deleteOne({ _id: route._id });
    if (hubA) await Hub.deleteOne({ _id: hubA._id });
    if (hubB) await Hub.deleteOne({ _id: hubB._id });

    await mongoose.disconnect();
  }
}

runDatabaseTests();
