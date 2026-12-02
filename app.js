const rupiah = n => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
let cart = [];
const grid=document.getElementById("productGrid");
const cartDrawer=document.getElementById("cartDrawer");
const overlay=document.getElementById("overlay");
const checkoutModal=document.getElementById("checkoutModal");
document.getElementById("qrisImage").src=STORE_CONFIG.QRIS_IMAGE_PATH;
document.getElementById("downloadQris").href=STORE_CONFIG.QRIS_IMAGE_PATH;
document.getElementById("downloadQris").download=STORE_CONFIG.QRIS_IMAGE_PATH.split("/").pop();

function renderProducts(filter="all"){
  const shown=PRODUCTS.filter(p=>filter==="all"||p.category===filter);
  grid.innerHTML=shown.map(p=>`
    <article class="product-card"><div class="product-visual ${p.visual}"><div class="visual-window"><span class="mini-top">HAGICS.S / CREATIVE</span><strong>${p.visualTitle}</strong><small>MADE WITH INTENTION</small></div></div>
    <div class="product-info"><span class="product-type">${p.label}</span><h3>${p.name}</h3><p>${p.description}</p>
    <div class="product-bottom"><span class="price">${rupiah(p.price)}</span><button class="add-button" data-add="${p.id}">+ Add to bag</button></div></div></article>`).join("");
  grid.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>addToCart(b.dataset.add));
}
function addToCart(id){const item=cart.find(x=>x.id===id);if(item)item.qty++;else cart.push({id,qty:1});renderCart();showToast("Added to your bag ✳")}
function changeQty(id,delta){const item=cart.find(x=>x.id===id);if(!item)return;item.qty+=delta;if(item.qty<=0)cart=cart.filter(x=>x.id!==id);renderCart()}
function total(){return cart.reduce((s,r)=>s+PRODUCTS.find(p=>p.id===r.id).price*r.qty,0)}
function renderCart(){
  const count=cart.reduce((s,x)=>s+x.qty,0);
  document.getElementById("cartCount").textContent=count;document.getElementById("drawerCount").textContent=`(${count})`;
  document.getElementById("cartTotal").textContent=rupiah(total());document.getElementById("checkoutTotal").textContent=rupiah(total());document.getElementById("qrisAmount").textContent=rupiah(total());
  const box=document.getElementById("cartItems");
  if(!cart.length){box.innerHTML='<div class="empty-state">Your bag is waiting for something lovely.</div>';return}
  box.innerHTML=cart.map(r=>{const p=PRODUCTS.find(x=>x.id===r.id);return `<div class="cart-row"><div><strong>${p.name}</strong><small>${rupiah(p.price)} each</small><div class="qty-controls"><button data-minus="${p.id}">−</button><span>${r.qty}</span><button data-plus="${p.id}">+</button></div></div><div style="text-align:right"><strong>${rupiah(p.price*r.qty)}</strong><br><button class="remove" data-remove="${p.id}">Remove</button></div></div>`}).join("");
  box.querySelectorAll("[data-minus]").forEach(b=>b.onclick=()=>changeQty(b.dataset.minus,-1));
  box.querySelectorAll("[data-plus]").forEach(b=>b.onclick=()=>changeQty(b.dataset.plus,1));
  box.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{cart=cart.filter(x=>x.id!==b.dataset.remove);renderCart()});
}
function openCart(){cartDrawer.classList.add("open");overlay.classList.add("show")}
function closeCart(){cartDrawer.classList.remove("open");overlay.classList.remove("show")}
function showToast(s){const t=document.getElementById("toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2500)}
function fileToBase64(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(",")[1]);reader.onerror=reject;reader.readAsDataURL(file)})}

document.querySelectorAll(".filter").forEach(b=>b.onclick=()=>{document.querySelectorAll(".filter").forEach(x=>x.classList.remove("active"));b.classList.add("active");renderProducts(b.dataset.filter)});
document.getElementById("openCart").onclick=openCart;document.getElementById("closeCart").onclick=closeCart;overlay.onclick=closeCart;
document.getElementById("checkoutBtn").onclick=()=>{if(!cart.length){showToast("Your bag is empty.");return}closeCart();checkoutModal.classList.add("show");document.getElementById("orderResult").classList.remove("show")};
document.getElementById("closeCheckout").onclick=()=>checkoutModal.classList.remove("show");
document.getElementById("proofFile").addEventListener("change",e=>{const f=e.target.files[0];document.getElementById("fileName").textContent=f?`${f.name} (${(f.size/1024/1024).toFixed(2)} MB)`:"No file selected"});
document.getElementById("menuToggle").onclick=()=>document.getElementById("navLinks").classList.toggle("open");
document.querySelectorAll("#navLinks a").forEach(a=>a.onclick=()=>document.getElementById("navLinks").classList.remove("open"));

document.getElementById("checkoutForm").addEventListener("submit",async e=>{
  e.preventDefault();
  if(!cart.length){showToast("Your bag is empty.");return}
  const file=document.getElementById("proofFile").files[0];
  if(!file){showToast("Please upload your payment proof.");return}
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){showToast("File must be JPG, PNG, or WEBP.");return}
  if(file.size>STORE_CONFIG.MAX_PROOF_SIZE){showToast("Image must be 5 MB or smaller.");return}
  if(!STORE_CONFIG.GOOGLE_SCRIPT_URL.startsWith("https://script.google.com/")){showToast("Configure Google Apps Script URL in js/config.js first.");return}
  const button=document.getElementById("submitOrder");button.disabled=true;button.textContent="Submitting order...";
  try{
    const form=new FormData(e.target);
    const proofBase64=await fileToBase64(file);
    const payload={
      action:"createOrder",
      customer:{name:form.get("name"),email:form.get("email"),phone:form.get("phone"),notes:form.get("notes")},
      items:cart.map(r=>({id:r.id,qty:r.qty})),
      proof:{fileName:file.name,mimeType:file.type,base64:proofBase64}
    };
    // text/plain avoids a browser CORS preflight for a simple Apps Script POST.
    const response=await fetch(STORE_CONFIG.GOOGLE_SCRIPT_URL,{method:"POST",mode:"cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(payload)});
    const result=await response.json();
    if(!response.ok||!result.success)throw new Error(result.message||"Order could not be saved.");
    const resultBox=document.getElementById("orderResult");
    resultBox.innerHTML=`<strong>Order submitted successfully!</strong><br>Order ID: <b>${escapeHtml(result.orderId)}</b><br>Status: MENUNGGU VERIFIKASI<br>Admin akan memeriksa pembayaranmu. Simpan nomor pesanan ini.`;
    resultBox.classList.add("show");
    cart=[];renderCart();e.target.reset();document.getElementById("fileName").textContent="No file selected";
    showToast("Order sent to Hagics.s ✳");
  }catch(err){
    console.error(err);showToast(err.message||"Submission failed. Please try again.");
  }finally{button.disabled=false;button.innerHTML='Submit order & payment proof <span>↗</span>'}
});
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
renderProducts();renderCart();
