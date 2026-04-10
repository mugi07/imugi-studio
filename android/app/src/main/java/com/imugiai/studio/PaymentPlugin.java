package com.imugiai.studio;

import android.app.Activity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.android.billingclient.api.*;

import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "PaymentPlugin")
public class PaymentPlugin extends Plugin {
    
    private BillingClient billingClient;
    private boolean isServiceConnected = false;
    private PluginCall pendingPurchaseCall = null;
    
    private final PurchasesUpdatedListener purchasesUpdatedListener = new PurchasesUpdatedListener() {
        @Override
        public void onPurchasesUpdated(BillingResult billingResult, List<Purchase> purchases) {
            if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK 
                && purchases != null) {
                for (Purchase purchase : purchases) {
                    handlePurchase(purchase);
                }
            } else if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED) {
                // L'utilisateur a annulé
                if (pendingPurchaseCall != null) {
                    JSObject result = new JSObject();
                    result.put("success", false);
                    result.put("cancelled", true);
                    pendingPurchaseCall.resolve(result);
                    pendingPurchaseCall = null;
                } else {
                    notifyListeners("purchaseCancelled", new JSObject());
                }
            } else {
                // Autre erreur
                if (pendingPurchaseCall != null) {
                    pendingPurchaseCall.reject("Purchase failed: " + billingResult.getResponseCode());
                    pendingPurchaseCall = null;
                }
            }
        }
    };
    
    private final BillingClientStateListener billingClientStateListener = new BillingClientStateListener() {
        @Override
        public void onBillingSetupFinished(BillingResult billingResult) {
            if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                isServiceConnected = true;
                // Vérifier les achats en attente au démarrage
                QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build();
                
                billingClient.queryPurchasesAsync(params, new PurchasesResponseListener() {
                    @Override
                    public void onQueryPurchasesResponse(BillingResult billingResult, List<Purchase> purchases) {
                        if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                            for (Purchase purchase : purchases) {
                                if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED 
                                    && !purchase.isAcknowledged()) {
                                    handlePurchase(purchase);
                                }
                            }
                        }
                    }
                });
            } else {
                isServiceConnected = false;
            }
        }
        
        @Override
        public void onBillingServiceDisconnected() {
            isServiceConnected = false;
            // Réessayer la connexion
            billingClient.startConnection(billingClientStateListener);
        }
    };
    
    @Override
    public void load() {
        super.load();
        initializeBillingClient();
    }
    
    private void initializeBillingClient() {
        billingClient = BillingClient.newBuilder(getContext())
            .setListener(purchasesUpdatedListener)
            .build();
        
        billingClient.startConnection(billingClientStateListener);
    }
    
    @PluginMethod
    public void getProducts(PluginCall call) {
        if (!isServiceConnected) {
            call.reject("Billing service not connected. Please wait and try again.");
            return;
        }
        
        try {
            com.getcapacitor.JSArray productIdsArray = call.getArray("productIds");
            if (productIdsArray == null || productIdsArray.length() == 0) {
                call.reject("Product IDs array is required");
                return;
            }
            
            List<QueryProductDetailsParams.Product> productList = new ArrayList<>();
            for (int i = 0; i < productIdsArray.length(); i++) {
                try {
                    String productId = productIdsArray.getString(i);
                    productList.add(QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(productId)
                        .setProductType(BillingClient.ProductType.INAPP)
                        .build());
                } catch (Exception e) {
                    // Ignore invalid entries
                }
            }
            
            if (productList.isEmpty()) {
                call.reject("No valid product IDs provided");
                return;
            }
            
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(productList)
                .build();
            
            billingClient.queryProductDetailsAsync(params, new ProductDetailsResponseListener() {
                @Override
                public void onProductDetailsResponse(BillingResult billingResult, QueryProductDetailsResult result) {
                    if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK 
                        && result != null) {
                        
                        List<ProductDetails> productDetailsList = result.getProductDetailsList();
                        if (productDetailsList == null) {
                             call.reject("No products found");
                             return;
                        }

                        com.getcapacitor.JSArray products = new com.getcapacitor.JSArray();
                        for (ProductDetails productDetails : productDetailsList) {
                            JSObject product = new JSObject();
                            product.put("productId", productDetails.getProductId());
                            
                            ProductDetails.OneTimePurchaseOfferDetails offerDetails = productDetails.getOneTimePurchaseOfferDetails();
                            if (offerDetails != null) {
                                product.put("price", offerDetails.getFormattedPrice());
                                product.put("priceAmountMicros", offerDetails.getPriceAmountMicros());
                                product.put("priceCurrencyCode", offerDetails.getPriceCurrencyCode());
                            }
                            
                            product.put("title", productDetails.getTitle());
                            product.put("description", productDetails.getDescription());
                            products.put(product);
                        }
                        
                        JSObject jsResult = new JSObject();
                        jsResult.put("products", products);
                        call.resolve(jsResult);
                    } else {
                        call.reject("Failed to query products: " + billingResult.getResponseCode());
                    }
                }
            });
        } catch (Exception e) {
            call.reject("Error getting products: " + e.getMessage());
        }
    }
    
    @PluginMethod
    public void purchase(PluginCall call) {
        if (!isServiceConnected) {
            call.reject("Billing service not connected. Please wait and try again.");
            return;
        }
        
        String productId = call.getString("productId");
        
        if (productId == null || productId.isEmpty()) {
            call.reject("Product ID is required");
            return;
        }
        
        // Stocker l'appel pour le résoudre plus tard
        pendingPurchaseCall = call;
        
        // Construire la liste des produits
        List<QueryProductDetailsParams.Product> productList = new ArrayList<>();
        productList.add(QueryProductDetailsParams.Product.newBuilder()
            .setProductId(productId)
            .setProductType(BillingClient.ProductType.INAPP)
            .build());
        
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
            .setProductList(productList)
            .build();
        
        billingClient.queryProductDetailsAsync(params, new ProductDetailsResponseListener() {
            @Override
            public void onProductDetailsResponse(BillingResult billingResult, QueryProductDetailsResult result) {
                List<ProductDetails> productDetailsList = result != null ? result.getProductDetailsList() : null;

                if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK 
                    && productDetailsList != null && !productDetailsList.isEmpty()) {
                    
                    ProductDetails productDetails = productDetailsList.get(0);
                    ProductDetails.OneTimePurchaseOfferDetails offerDetails = productDetails.getOneTimePurchaseOfferDetails();
                    
                    if (offerDetails == null) {
                        if (pendingPurchaseCall != null) {
                            pendingPurchaseCall.reject("Product does not have a one-time purchase offer");
                            pendingPurchaseCall = null;
                        }
                        return;
                    }
                    
                    BillingFlowParams.ProductDetailsParams productDetailsParams = BillingFlowParams.ProductDetailsParams.newBuilder()
                        .setProductDetails(productDetails)
                        .build();
                    
                    List<BillingFlowParams.ProductDetailsParams> productDetailsParamsList = new ArrayList<>();
                    productDetailsParamsList.add(productDetailsParams);
                    
                    BillingFlowParams flowParams = BillingFlowParams.newBuilder()
                        .setProductDetailsParamsList(productDetailsParamsList)
                        .build();
                    
                    Activity activity = getActivity();
                    if (activity != null) {
                        BillingResult launchResult = billingClient.launchBillingFlow(activity, flowParams);
                        
                        if (launchResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                            if (pendingPurchaseCall != null) {
                                pendingPurchaseCall.reject("Failed to launch billing flow: " + launchResult.getResponseCode());
                                pendingPurchaseCall = null;
                            }
                        }
                        // Le résultat sera géré dans onPurchasesUpdated
                    } else {
                        if (pendingPurchaseCall != null) {
                            pendingPurchaseCall.reject("Activity is null");
                            pendingPurchaseCall = null;
                        }
                    }
                } else {
                    if (pendingPurchaseCall != null) {
                        pendingPurchaseCall.reject("Failed to query product details: " + billingResult.getResponseCode());
                        pendingPurchaseCall = null;
                    }
                }
            }
        });
    }
    
    @PluginMethod
    public void restorePurchases(PluginCall call) {
        if (!isServiceConnected) {
            call.reject("Billing service not connected. Please wait and try again.");
            return;
        }
        
        QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.INAPP)
            .build();
        
        billingClient.queryPurchasesAsync(params, new PurchasesResponseListener() {
            @Override
            public void onQueryPurchasesResponse(BillingResult billingResult, List<Purchase> purchases) {
                if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    com.getcapacitor.JSArray purchaseList = new com.getcapacitor.JSArray();
                    
                    for (Purchase purchase : purchases) {
                        JSObject purchaseObj = new JSObject();
                        purchaseObj.put("orderId", purchase.getOrderId());
                        purchaseObj.put("packageName", purchase.getPackageName());
                        purchaseObj.put("purchaseToken", purchase.getPurchaseToken());
                        purchaseObj.put("purchaseTime", purchase.getPurchaseTime());
                        
                        com.getcapacitor.JSArray products = new com.getcapacitor.JSArray();
                        for (String productId : purchase.getProducts()) {
                            products.put(productId);
                        }
                        purchaseObj.put("productIds", products);
                        purchaseObj.put("signature", purchase.getSignature());
                        purchaseObj.put("isAcknowledged", purchase.isAcknowledged());
                        purchaseObj.put("isAutoRenewing", purchase.isAutoRenewing());
                        
                        purchaseList.put(purchaseObj);
                    }
                    
                    JSObject result = new JSObject();
                    result.put("purchases", purchaseList);
                    call.resolve(result);
                } else {
                    call.reject("Failed to restore purchases: " + billingResult.getResponseCode());
                }
            }
        });
    }
    
    private void handlePurchase(Purchase purchase) {
        if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
            // Résoudre l'appel en attente
            if (pendingPurchaseCall != null) {
                JSObject result = new JSObject();
                result.put("success", true);
                List<String> products = purchase.getProducts();
                result.put("productId", products.isEmpty() ? "" : products.get(0));
                result.put("purchaseToken", purchase.getPurchaseToken());
                result.put("orderId", purchase.getOrderId());
                pendingPurchaseCall.resolve(result);
                pendingPurchaseCall = null;
            }
            
            // Notifier les listeners
            JSObject listenerResult = new JSObject();
            listenerResult.put("success", true);
            List<String> products = purchase.getProducts();
            listenerResult.put("productId", products.isEmpty() ? "" : products.get(0));
            listenerResult.put("purchaseToken", purchase.getPurchaseToken());
            notifyListeners("purchaseSuccess", listenerResult);
            
            // Consommer l'achat (pour les produits consommables)
            AcknowledgePurchaseParams acknowledgeParams = AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(purchase.getPurchaseToken())
                .build();
            
            billingClient.acknowledgePurchase(acknowledgeParams, new AcknowledgePurchaseResponseListener() {
                @Override
                public void onAcknowledgePurchaseResponse(BillingResult billingResult) {
                    if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                        // Achat consommé avec succès
                    }
                }
            });
        } else if (purchase.getPurchaseState() == Purchase.PurchaseState.PENDING) {
            // Achat en attente
            if (pendingPurchaseCall != null) {
                JSObject result = new JSObject();
                result.put("success", false);
                result.put("pending", true);
                pendingPurchaseCall.resolve(result);
                pendingPurchaseCall = null;
            }
        }
    }
}
