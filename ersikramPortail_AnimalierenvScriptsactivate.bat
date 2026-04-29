[1mdiff --git a/frontend/src/app/home/shop-section/shop-section.html b/frontend/src/app/home/shop-section/shop-section.html[m
[1mindex c17bda4..74bba80 100644[m
[1m--- a/frontend/src/app/home/shop-section/shop-section.html[m
[1m+++ b/frontend/src/app/home/shop-section/shop-section.html[m
[36m@@ -1,8 +1,8 @@[m
 <section class="shop">[m
   <div class="shop-container">[m
     <div class="section-header">[m
[31m-      <h2 class="section-title">[m
[31m-        Notre <span class="gradient-text">Boutique</span>[m
[32m+[m[32m      <h2 class="text-4xl md:text-5xl font-serif font-bold bg-gradient-to-r from-gray-900 to-dark-charcoal bg-clip-text text-transparent mb-4">[m
[32m+[m[32m        Notre <span>Boutique</span>[m
       </h2>[m
     </div>[m
 [m
[36m@@ -41,7 +41,10 @@[m
     </div>[m
 [m
     <div class="more-products">[m
[31m-      <button class="btn-outline-shop">Voir plus de produits</button>[m
[32m+[m[32m      <button class="inline-flex items-center space-x-3 bg-gradient-to-r from-gold to-yellow-400 hover:from-yellow-400 hover:to-gold text-white font-bold py-5 px-12 rounded-3xl text-lg shadow-2xl hover:shadow-3xl transition-all duration-300 hover:-translate-y-1">[m
[32m+[m[32m        Voir plus de produits[m
[32m+[m[32m        <i class="fa-solid fa-arrow-right"></i>[m
[32m+[m[32m      </button>[m
     </div>[m
   </div>[m
 </section>[m
\ No newline at end of file[m
[m
[32m+[m[32m  border-radius: var(--radius-full);[m
[32m+[m[32m  border: none;[m
[32m+[m[32m  background: var(--gray-200);[m
[32m+[m[32m  cursor: pointer;[m
[32m+[m[32m  transition: var(--transition);[m
[32m+[m[32m  font-weight: 500;[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.categories button.active,[m
[32m+[m[32m.filters button.active {[m
[32m+[m[32m  background: var(--gradient-orange);[m
[32m+[m[32m  color: white;[m
[32m+[m[32m  box-shadow: var(--shadow-sm);[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m/* Grid */[m
[32m+[m[32m.products {[m
[32m+[m[32m  display: grid;[m
[32m+[m[32m  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));[m
[32m+[m[32m  gap: 30px;[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m/* Card */[m
[32m+[m[32m.card {[m
[32m+[m[32m  background: white;[m
[32m+[m[32m  border-radius: var(--radius-lg);[m
[32m+[m[32m  overflow: hidden;[m
[32m+[m[32m  box-shadow: var(--shadow-md);[m
[32m+[m[32m  transition: var(--transition);[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.card:hover {[m
[32m+[m[32m  transform: translateY(-5px);[m
[32m+[m[32m  box-shadow: var(--shadow-lg);[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.image-wrapper {[m
[32m+[m[32m  position: relative;[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.image-wrapper img {[m
[32m+[m[32m  width: 100%;[m
[32m+[m[32m  height: 250px;[m
[32m+[m[32m  object-fit: cover;[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.badge {[m
[32m+[m[32m  position: absolute;[m
[32m+[m[32m  top: 15px;[m
[32m+[m[32m  left: 15px; background: var(--orange);[m
[32m+[m[32m  color: white;[m
[32m+[m[32m  padding: 5px 12px;[m
[32m+[m[32m  border-radius: var(--radius-full);[m
[32m+[m[32m  font-size: 12px;[m
[32m+[m[32m  font-weight: 600;[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.card-body {[m
[32m+[m[32m  padding: 20px;[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.rating {[m
[32m+[m[32m  display: flex;[m
[32m+[m[32m  align-items: center;[m
[32m+[m[32m  gap: 5px;[m
[32m+[m[32m  font-size: 14px;[m
[32m+[m[32m  color: var(--gray-500);[m
[32m+[m[32m  margin: 10px 0;[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.rating::before {[m
[32m+[m[32m  content: '★';[m
[32m+[m[32m  color: var(--accent);[m
[32m+[m[32m}[m
[32m+[m[32m.price {[m
[32m+[m[32m  margin: 10px 0;[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.price .new {[m
[32m+[m[32m  color: var(--orange);[m
[32m+[m[32m  font-weight: bold;[m
[32m+[m[32m  font-size: 18px;[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.price .old {[m
[32m+[m[32m  text-decoration: line-through;[m
[32m+[m[32m  margin-left: 10px; color: var(--gray-400);[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.add-btn {[m
[32m+[m[32m  width: 100%;[m
[32m+[m[32m  padding: 10px;[m
[32m+[m[32m  border-radius: var(--radius-full);[m
[32m+[m[32m  border: none;[m
[32m+[m[32m  background: var(--gradient-orange);[m
[32m+[m[32m  color: white;[m
[32m+[m[32m  cursor: pointer;[m
[32m+[m[32m  transition: var(--transition);[m
[32m+[m[32m  font-weight: 600;[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.add-btn:hover {[m
[32m+[m[32m  transform: translateY(-2px);[m
[32m+[m[32m  box-shadow: 0 4px 12px rgba(255, 140, 0, 0.3);[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.more-products {[m
[32m+[m[32m  text-align: center;[m
[32m+[m[32m  margin-top: 60px;[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.btn-outline-shop {[m
[32m+[m[32m  background: transparent;[m
[32m+[m[32m  border: 2px solid var(--orange);[m
[32m+[m[32m  padding: 12px 28px;[m
[32m+[m[32m  border-radius: var(--radius-full);[m
[32m+[m[32m  color: var(--orange);[m
[32m+[m[32m  font-weight: 600;[m
[32m+[m[32m  cursor: pointer;[m
[32m+[m[32m  transition: var(--transition);[m
[32m+[m[32m  font-size: 15px;[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32m.btn-outline-shop:hover {[m
[32m+[m[32m  background: var(--orange);[m
[32m+[m[32m  color: white;[m
[32m+[m[32m  transform: translateY(-2px);[m
[32m+[m[32m  box-shadow: 0 4px 12px rgba(255, 140, 0, 0.2);[m
[32m+[m[32m}[m
\ No newline at end of file[m
