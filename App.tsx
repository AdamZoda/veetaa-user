
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { View, CategoryID, Store, CartItem, Order, Product, UserProfile, OrderStatus, Language } from './types';
import { CATEGORY_ICONS, CATEGORY_COLORS, TRANSLATIONS } from './constants';
import { supabase, getEmailRedirectUrl } from './lib/supabase';
import { setupNotificationListeners, initializePushNotifications, isNativePlatform } from './lib/notifications';
import Welcome from './views/Welcome';
import Home from './views/Home';
import AllStores from './views/AllStores';
import CategoryDetail from './views/CategoryDetail';
import StoreDetail from './views/StoreDetail';
import Checkout from './views/Checkout';
import Confirmation from './views/Confirmation';
import Login from './views/Login';
import Signup from './views/Signup';
import OtpVerification from './views/OtpVerification';
import EmailVerification from './views/EmailVerification';
import EmailVerified from './views/EmailVerified';
import PasswordReset from './views/PasswordReset';
import PermissionsRequest from './views/PermissionsRequest';
import Favorites from './views/Favorites';
import Settings from './views/Settings';
import Tracking from './views/Tracking';
import History from './views/History';
import Help from './views/Help';
import ProductOrderView from './views/ProductOrderView';
import ProfileEdit from './views/ProfileEdit';
import Privacy from './views/Privacy';
import Notifications from './views/Notifications';
import { ShoppingCart, User, ArrowLeft, Heart, Phone, Bell } from 'lucide-react';
import { subscribeToSettings, AppSettings } from './lib/settingsService';

export default function App() {
  const navigate = useNavigate();
  const [view, setView] = useState<View>('WELCOME');
  const [navHistory, setNavHistory] = useState<View[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [language, setLanguage] = useState<Language>('fr');
  const [isExplorerMode, setIsExplorerMode] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');
  const [pendingPhone, setPendingPhone] = useState('');
  const [pendingName, setPendingName] = useState('');
  const [pendingPassword, setPendingPassword] = useState('');
  const [returnPixel, setReturnPixel] = useState<View | null>(null);

  const t = (key: string) => TRANSLATIONS[language][key] || key;

  const [selectedCategory, setSelectedCategory] = useState<CategoryID | null>(null);
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [textOrder, setTextOrder] = useState('');
  const [prescriptionImage, setPrescriptionImage] = useState<string | null>(null);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [notification, setNotification] = useState<{ title: string; body: string } | null>(null);
  const [storesData, setStoresData] = useState<Store[]>([]);
  const [productsData, setProductsData] = useState<Product[]>([]);
  const [categoriesData, setCategoriesData] = useState<any[]>([]);
  const [subCategoriesData, setSubCategoriesData] = useState<any[]>([]);
  const [appSettings, setAppSettings] = useState<AppSettings>({ support_number: '+212600000000' });

  useEffect(() => {
    const initApp = async () => {
      // Check if URL contains error parameters (expired email link)
      const urlParams = new URLSearchParams(window.location.search);
      const errorCode = urlParams.get('error_code');
      const errorDescription = urlParams.get('error_description');

      if (errorCode === 'otp_expired' || errorDescription?.includes('expired')) {
        alert('Le lien de vérification a expiré. Veuillez vous inscrire à nouveau ou demander un nouveau lien.');
        window.history.replaceState(null, '', window.location.pathname);
        setView('SIGNUP');
        return;
      }

      // Check if URL contains verified hash (from email link)
      if (window.location.hash === '#verified') {
        setView('EMAIL_VERIFIED');
        // Clear the hash
        window.history.replaceState(null, '', window.location.pathname);
        return;
      }

      const savedUser = localStorage.getItem('veetaa_user');
      const parsedUser = savedUser ? JSON.parse(savedUser) : null;

      // If user exists in localStorage, set view to HOME and restore user state
      if (parsedUser) {
        setUser(parsedUser);
        if (parsedUser.language) setLanguage(parsedUser.language);

        console.log('User restored from localStorage:', parsedUser);
      }

      // Check for existing Supabase session
      try {
        const { data: { session } } = await supabase.auth.getSession();
        console.log('Initial session check:', session ? 'Session found' : 'No session');

        if (session?.user) {
          // User has active session
          const { data } = await supabase.auth.getUser();
          if (data?.user) {
            setUser(prev => {
              const baseUser = prev || parsedUser;
              const nextUser = baseUser
                ? { ...baseUser, id: data.user.id, isLoggedIn: true }
                : { fullName: 'Utilisateur', phone: '', isLoggedIn: true, language, id: data.user.id };
              localStorage.setItem('veetaa_user', JSON.stringify(nextUser));
              return nextUser;
            });

            fetchOrders(data.user.id, parsedUser?.phone);
          }
        } else if (parsedUser?.id) {
          // User data in localStorage but no Supabase session
          fetchOrders(parsedUser.id, parsedUser.phone);
        }
      } catch (error) {
        console.error('Error checking session:', error);
      }
      const savedFavs = localStorage.getItem('veetaa_favorites');
      if (savedFavs) setFavorites(JSON.parse(savedFavs));

      const savedCart = localStorage.getItem('veetaa_cart');
      if (savedCart) {
        try {
          const parsedCart = JSON.parse(savedCart);
          setCart(parsedCart);
        } catch (error) {
          console.error('Error loading local cart:', error);
        }
      }

      const savedOrders = localStorage.getItem('veetaa_orders');
      if (savedOrders) {
        try {
          const parsedOrders = JSON.parse(savedOrders);
          setOrders(parsedOrders);
        } catch (error) {
          console.error('Error loading local orders:', error);
        }
      }

      // Initialize push notifications on native platform
      if (isNativePlatform()) {
        setupNotificationListeners(
          // Token received callback
          (token) => {
            console.log('Device token received:', token);
            // Token is already saved in lib/notifications.ts
          },
          // Notification received callback (when app is in foreground)
          (notification) => {
            console.log('Notification received in foreground:', notification);
            setNotification({
              title: notification.title || 'New notification',
              body: notification.body || ''
            });
            // Auto-hide after 5 seconds
            setTimeout(() => setNotification(null), 5000);
          },
          // Notification action callback (when user taps notification)
          (action) => {
            console.log('Notification tapped:', action);
            const data = action.notification.data;

            // Handle different notification types
            if (data?.type === 'order_update' && data?.orderId) {
              // Navigate to order tracking
              const order = orders.find(o => o.id === data.orderId);
              if (order) {
                setCurrentOrder(order);
                setView('TRACKING');
              }
            } else if (data?.type === 'promotion' && data?.categoryId) {
              // Navigate to category
              setSelectedCategory(data.categoryId as CategoryID);
              setView('CATEGORY');
            }
          }
        );
      }
    };
    initApp();
  }, []);

  // Listen to auth state changes to maintain session
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event, session ? 'Session active' : 'No session');

      if (event === 'SIGNED_IN' && session?.user) {
        // User signed in - update user state
        const savedUser = localStorage.getItem('veetaa_user');
        const parsedUser = savedUser ? JSON.parse(savedUser) : null;

        setUser(prev => {
          const baseUser = prev || parsedUser;
          const nextUser = baseUser
            ? { ...baseUser, id: session.user.id, isLoggedIn: true }
            : { fullName: 'Utilisateur', phone: '', isLoggedIn: true, language, id: session.user.id };
          try {
            localStorage.setItem('veetaa_user', JSON.stringify(nextUser));
          } catch (e) {
            console.warn('LocalStorage quota exceeded during auth change:', e);
          }
          return nextUser;
        });
      } else if (event === 'SIGNED_OUT') {
        // User signed out - clear state
        console.log('User signed out');
        // Don't automatically clear user if they have local data
        // setUser(null);
        // localStorage.removeItem('veetaa_user');
      } else if (event === 'TOKEN_REFRESHED') {
        console.log('Token refreshed - session maintained');
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [language]);

  // Persist cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('veetaa_cart', JSON.stringify(cart));
    } catch (error) {
      console.warn('LocalStorage quota exceeded for cart:', error);
      // If we can't save the whole cart, we still want the app to function
    }
  }, [cart]);

  // Subscribe to settings changes
  useEffect(() => {
    const unsubscribe = subscribeToSettings((settings) => {
      setAppSettings(settings);
      console.log('App settings loaded/updated:', settings);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const fetchCatalog = async () => {
      try {
        const [categoriesRes, storesRes, productsRes, subCategoriesRes] = await Promise.all([
          supabase.from('categories').select('*').order('display_order', { ascending: true }),
          supabase.from('stores').select('*').order('is_featured', { ascending: false }).order('created_at', { ascending: false }),
          supabase.from('products').select('*').order('created_at', { ascending: false }),
          supabase.from('sub_categories').select('*').order('name', { ascending: true })
        ]);

        if (categoriesRes.data && categoriesRes.data.length > 0) {
          const mappedCategories = categoriesRes.data
            .map((cat: any) => {
              // Select name based on current language
              let categoryName = cat.name_fr || cat.name_en || cat.name_ar || cat.id;
              if (language === 'ar' && cat.name_ar) {
                categoryName = cat.name_ar;
              } else if (language === 'en' && cat.name_en) {
                categoryName = cat.name_en;
              } else if (cat.name_fr) {
                categoryName = cat.name_fr;
              }

              return {
                id: cat.id as CategoryID,
                name: categoryName,
                icon: cat.image_url || null,
                color: cat.color_class || CATEGORY_COLORS[cat.id] || 'bg-slate-500'
              };
            })
            .filter((cat: any) => !!cat.id);
          if (mappedCategories.length > 0) {
            setCategoriesData(mappedCategories);
          }
        } else {
          console.log('📦 Categories table is empty. No categories to display.');
        }

        if (subCategoriesRes.data) {
          setSubCategoriesData(subCategoriesRes.data);
        }

        if (storesRes.data) {
          const mappedStores: Store[] = storesRes.data.map((store: any) => ({
            id: store.id,
            name: store.name,
            category: store.category_id as CategoryID,
            type: store.type || 'products',
            image: store.image_url || '',
            menuImage: store.menu_image_url || undefined,
            rating: store.rating || undefined,
            deliveryTimeMin: store.delivery_time_min || undefined,
            deliveryFee: store.delivery_fee || undefined,
            sub_category: store.sub_category || undefined,
            isOpen: store.is_open ?? undefined,
            isFeatured: store.is_featured ?? false,
            hasProducts: store.has_products ?? true,
            is_new: store.is_new ?? false
          }));
          setStoresData(mappedStores);
        }

        if (productsRes.data) {
          const mappedProducts: Product[] = productsRes.data.map((product: any) => ({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            image: product.image_url || '',
            description: product.description || undefined,
            storeId: product.store_id || undefined,
            productImages: product.product_images || []
          }));
          setProductsData(mappedProducts);
        }
      } catch (error) {
        console.error('Error fetching catalog:', error);
      }
    };

    fetchCatalog();
  }, [language]);

  const storesWithProducts = useMemo(() => {
    return storesData
      .filter(store => !store.is_deleted)
      .map(store => ({
        ...store,
        products: productsData.filter(product => product.storeId === store.id).map(product => ({
          ...product,
          storeName: store.name,
          category: store.category
        }))
      }));
  }, [storesData, productsData]);

  const fetchOrders = async (userId: string, fallbackPhone?: string) => {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (data && !error) {
      // Map database snake_case to frontend camelCase
      const mappedOrders: Order[] = data.map(o => ({
        id: o.id.toString(),
        userId: o.user_id || undefined,
        storeId: o.store_id || undefined,
        customerName: o.customer_name,
        phone: fallbackPhone || '',
        location: o.delivery_lat && o.delivery_lng ? { lat: o.delivery_lat, lng: o.delivery_lng } : null,
        items: o.items || [],
        textOrder: o.text_order_notes,
        prescriptionImage: o.prescription_base64,
        paymentReceiptImage: o.payment_receipt_base64,
        total: o.total_products,
        status: o.status,
        paymentMethod: o.payment_method,
        timestamp: new Date(o.created_at).getTime(),
        category: o.category_name || 'Autre',
        storeName: o.store_name
      }));
      setOrders(mappedOrders);
    }
  };

  useEffect(() => {
    if (!user?.id) return;

    // Initial fetch
    fetchOrders(user.id, user.phone || user.email);

    const channel = supabase
      .channel('orders-realtime-' + user.id)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${user.id}`
        },
        async (payload) => {
          console.log('Order status updated in real-time:', payload);
          console.log('New status value:', payload.new?.status);
          console.log('Order ID:', payload.new?.id);

          // Update the specific order in state immediately
          if (payload.new) {
            setOrders(prevOrders => {
              console.log('Current orders before update:', prevOrders);
              const updated = prevOrders.map(order => {
                if (order.id === payload.new.id.toString()) {
                  console.log('✅ Updating order', order.id, 'from', order.status, 'to', payload.new.status);
                  return {
                    ...order,
                    status: payload.new.status,
                    paymentMethod: payload.new.payment_method,
                    textOrder: payload.new.text_order_notes,
                    prescriptionImage: payload.new.prescription_base64,
                    paymentReceiptImage: payload.new.payment_receipt_base64
                  };
                }
                return order;
              });
              console.log('Orders after update:', updated);
              return updated;
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${user.id}`
        },
        async (payload) => {
          console.log('New order created:', payload);
          // Refetch all orders on new order
          await fetchOrders(user.id, user.phone || user.email);
        }
      )
      .subscribe((status) => {
        console.log('Realtime subscription status:', status);
        if (status === 'SUBSCRIBED') {
          console.log('✅ Successfully subscribed to order updates');
        }
      });

    return () => {
      console.log('Cleaning up realtime subscription');
      supabase.removeChannel(channel);
    };
  }, [user?.id, user?.phone, user?.email]);

  const handleAddToCart = async (product: Product, quantity: number, note?: string, image?: string) => {
    let finalImage = image;

    // Aggressively compress images before adding to cart to save localStorage quota
    if (image && image.startsWith('data:')) {
      try {
        const { compressDataUrl } = await import('./lib/imageUtils');
        finalImage = await compressDataUrl(image, 400, 0.3);
      } catch (e) {
        console.warn('Compression failed, using original:', e);
      }
    }

    setCart(prevCart => {
      // Find index of item with same product ID AND same note (to avoid merging different instructions)
      const existingItemIndex = prevCart.findIndex(item =>
        item.product?.id === product.id && item.note === note && item.image_base64 === finalImage
      );

      if (existingItemIndex > -1) {
        const updatedCart = [...prevCart];
        updatedCart[existingItemIndex].quantity += quantity;
        return updatedCart;
      }

      const newItem: CartItem = {
        product,
        quantity,
        note,
        image_base64: finalImage || undefined,
        storeId: product.storeId,
        storeName: product.storeName
      };

      return [...prevCart, newItem];
    });

    showNotification(t('success'), t('addedToCart'));
  };

  const handlePermissionsGranted = async () => {
    const { data } = await supabase.auth.getUser();
    const newUser = { fullName: pendingName || 'Utilisateur', phone: pendingPhone, isLoggedIn: true, language, id: data?.user?.id };
    setUser(newUser);
    localStorage.setItem('veetaa_user', JSON.stringify(newUser));

    try {
      if (data?.user?.id) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          phone: pendingPhone,
          full_name: pendingName || 'Utilisateur',
          language: language,
          is_admin: false,
          is_blocked: false,
          total_orders: 0
        }, { onConflict: 'id' });
      }
    } catch (error) {
      console.error('Error saving profile:', error);
    }

    setView('HOME');
  };

  const saveOrder = async (order: Order) => {
    // 1. Préparer l'objet pour la base de données (Mapping camelCase -> snake_case)
    const dbOrder = {
      user_id: user?.id,
      store_id: selectedStore?.id,
      customer_name: order.customerName,
      status: order.status,
      total_products: order.total,
      total_final: order.total + (order.deliveryFee || 15),
      delivery_fee: order.deliveryFee || 15,
      payment_method: order.paymentMethod,
      payment_receipt_base64: order.paymentReceiptImage,
      prescription_base64: order.prescriptionImage,
      text_order_notes: order.textOrder,
      delivery_lat: order.location?.lat,
      delivery_lng: order.location?.lng,
      category_name: order.category,
      store_name: order.storeName,
      items: order.items, // Stocké en JSONB
      delivery_note: order.delivery_note
    };

    console.log("Inserting dbOrder:", dbOrder);
    const { data, error } = await supabase.from('orders').insert([dbOrder]).select();

    if (error) {
      console.error("Supabase Insertion Error:", error);
      showNotification(t('error'), t('orderError') + " (" + error.message + ")");
      // Fallback local save logic... (as before)
      const localOrder = {
        ...order,
        prescriptionImage: order.prescriptionImage ? 'base64_data' : null,
        paymentReceiptImage: order.paymentReceiptImage ? 'base64_data' : null
      };
      setOrders([localOrder, ...orders]);
      try { localStorage.setItem('veetaa_orders', JSON.stringify([localOrder, ...orders])); } catch (e) { }
      setCurrentOrder(localOrder);
      setView('CONFIRMATION');
      setCart([]);
    } else if (data) {
      const orderId = data[0].id;

      // 2. Insérer les articles dans la nouvelle table order_items
      const orderItems = cart.map(item => ({
        order_id: orderId,
        store_id: item.storeId,
        store_name: item.storeName,
        product_id: (item.product?.id && !item.product.id.startsWith('custom-')) ? item.product.id : null,
        product_name: item.product?.name,
        price: item.product?.price || 0,
        quantity: item.quantity,
        note: item.note,
        image_base64: item.image_base64
      }));

      const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
      if (itemsError) console.error("Error inserting order items:", itemsError);

      const finalOrder = { ...order, id: orderId.toString() };
      setOrders([finalOrder, ...orders]);
      if (!user?.id) {
        try {
          localStorage.setItem('veetaa_orders', JSON.stringify([finalOrder, ...orders]));
        } catch (e) {
          console.warn('LocalStorage quota exceeded for orders:', e);
        }
      }
      setCurrentOrder(finalOrder);
      setView('CONFIRMATION');
      setCart([]);
      setTextOrder('');
      setPrescriptionImage(null);
    }
  };

  const showNotification = (title: string, body: string) => {
    setNotification({ title, body });
    setTimeout(() => setNotification(null), 5000);
  };

  const toggleFavorite = async (storeId: string) => {
    if (!user) {
      if (confirm(t('loginRequired'))) {
        setReturnPixel('HOME'); // Return to home after login
        setView('LOGIN');
      }
      return;
    }
    setFavorites(prev => {
      const updated = prev.includes(storeId) ? prev.filter(id => id !== storeId) : [...prev, storeId];
      try {
        localStorage.setItem('veetaa_favorites', JSON.stringify(updated));
      } catch (e) {
        console.warn('LocalStorage quota exceeded for favorites:', e);
      }

      // Sync with database if user has ID
      if (user?.id) {
        const isAdding = !prev.includes(storeId);
        if (isAdding) {
          supabase.from('favorites').insert({
            user_id: user.id,
            store_id: storeId
          }).then(({ error }) => {
            if (error) console.error('Error adding favorite:', error);
          });
        } else {
          supabase.from('favorites')
            .delete()
            .eq('user_id', user.id)
            .eq('store_id', storeId)
            .then(({ error }) => {
              if (error) console.error('Error removing favorite:', error);
            });
        }
      }

      return updated;
    });
  };

  const handleLanguageChange = (newLang: Language) => {
    setLanguage(newLang);
    if (user) {
      const updatedUser = { ...user, language: newLang };
      setUser(updatedUser);
      try {
        localStorage.setItem('veetaa_user', JSON.stringify(updatedUser));
      } catch (e) {
        console.warn('LocalStorage quota exceeded for user:', e);
      }

      // Update in Supabase if user is logged in
      if (user.id) {
        supabase.from('profiles').update({ language: newLang }).eq('id', user.id);
      }
    }
  };

  const handleLoginSuccess = async (email: string) => {
    // Password login - user is already authenticated, just update state
    const { data } = await supabase.auth.getUser();
    if (data?.user) {
      // Fetch profile from database
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();

      const newUser = {
        fullName: profile?.full_name || 'Utilisateur',
        phone: profile?.phone || '',
        email: email,
        isLoggedIn: true,
        language: profile?.language || language,
        id: data.user.id
      };
      setUser(newUser);
      try {
        localStorage.setItem('veetaa_user', JSON.stringify(newUser));
      } catch (e) {
        console.warn('LocalStorage quota exceeded for user:', e);
      }

      // Clear pending credentials
      setPendingEmail('');
      setPendingPassword('');

      setView(returnPixel || 'HOME');
      setReturnPixel(null);
      fetchOrders(data.user.id, profile?.phone);
    }
  };
  const handleSignupSuccess = async (name: string, email: string, password: string, phone?: string) => {
    // Store email and password temporarily for login after verification
    setPendingEmail(email);
    setPendingPassword(password);

    // Show email verification page
    setView('EMAIL_VERIFICATION');
  };

  const handleForgotPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: getEmailRedirectUrl(),
      });

      if (error) {
        alert(error.message);
        return;
      }

      alert('Un email de réinitialisation a été envoyé à ' + email);
      setPendingEmail(email);
      setView('LOGIN');
    } catch (err: any) {
      alert('Erreur réseau. Vérifiez votre connexion.');
    }
  };
  const handleOtpVerified = () => {
    // If no password, this is password reset - go to password reset view
    if (!pendingPassword && !pendingName) {
      setView('PASSWORD_RESET');
    } else {
      // This is signup - go to permissions
      setView('PERMISSIONS');
    }
  };
  const handlePasswordResetSuccess = () => {
    // Clear pending data
    setPendingEmail('');
    setPendingPhone('');
    setPendingPassword('');
    setPendingName('');
    // Go back to login
    setView('LOGIN');
  };

  const handleRateOrder = async (orderId: string, deliveryRating: number) => {
    setOrders(prev => {
      const updated = prev.map(o => o.id === orderId ? { ...o, delivery_rating: deliveryRating } : o);
      if (!user?.id) {
        localStorage.setItem('veetaa_orders', JSON.stringify(updated));
      }
      return updated;
    });
    await supabase.from('orders').update({ delivery_rating: deliveryRating }).eq('id', orderId);
    showNotification(t('success'), t('ratingSaved'));
  };

  const handleEditProfile = () => {
    setView('PROFILE_EDIT');
  };

  const handleProfileSave = async (fullName: string, email: string, phone: string) => {
    if (!user) return;

    // Check if phone number changed
    const phoneChanged = phone !== user.phone;

    // Update local state
    const updatedUser: UserProfile = {
      ...user,
      fullName,
      email,
      phone
    };
    setUser(updatedUser);
    try {
      localStorage.setItem('veetaa_user', JSON.stringify(updatedUser));
    } catch (e) {
      console.warn('LocalStorage quota exceeded for user profile:', e);
    }

    try {
      if (user.id) {
        const profileData = {
          phone: phone,
          full_name: fullName,
          language: user.language || 'fr',
          updated_at: new Date().toISOString()
        };
        const { error } = await supabase
          .from('profiles')
          .update(profileData)
          .eq('id', user.id);

        if (error) throw error;

        if (phoneChanged) {
          setPendingPhone(phone);
          fetchOrders(user.id, phone);
        }
      }

      showNotification(t('success'), t('profileUpdated'));
    } catch (error) {
      console.error('Profile update error:', error);
      throw error;
    }
  };

  const cartTotal = useMemo(() => cart.reduce((acc, item) => acc + (item.product?.price || 0) * item.quantity, 0), [cart]);

  const deliveryFee = useMemo(() => {
    if (cart.length === 0) return 0;
    const storeIds = Array.from(new Set(cart.map(item => item.storeId).filter(Boolean)));
    if (storeIds.length === 0) return 15;
    const fees = storeIds.map(id => storesData.find(s => s.id === id)?.deliveryFee ?? 15);
    const sum = fees.reduce((a, b) => a + b, 0);
    return Math.round(sum / fees.length);
  }, [cart, storesData]);

  const updateCartItemQuantity = (index: number, quantity: number) => {
    setCart(prev => prev.map((item, i) => i === index ? { ...item, quantity } : item));
  };

  const removeCartItem = (index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const handleLogout = async () => {
    try {
      // Sign out from Supabase
      await supabase.auth.signOut();
      console.log('Signed out from Supabase');
    } catch (error) {
      console.error('Error signing out:', error);
    }

    // Clear local state and storage
    setUser(null);
    localStorage.removeItem('veetaa_user');
    localStorage.removeItem('veetaa-auth-token');
    setView('WELCOME');
  };

  const handleBack = () => {
    if (navHistory.length > 0) {
      const prev = navHistory[navHistory.length - 1];
      setNavHistory(history => history.slice(0, -1));
      setView(prev);
    } else {
      setView('HOME');
    }
    // Navigation helpers
    const navigate = (nextView: View) => {
      setNavHistory(history => [...history, view]);
      setView(nextView);
    }
  };

  const isHeaderVisible = !['WELCOME', 'LOGIN', 'SIGNUP', 'OTP_VERIFICATION', 'PASSWORD_RESET', 'EMAIL_VERIFICATION', 'EMAIL_VERIFIED', 'PERMISSIONS', 'CONFIRMATION'].includes(view);

  return (
    <div className={`min-h-screen w-full sm:max-w-md sm:mx-auto bg-white sm:shadow-xl relative flex flex-col overflow-hidden ${language === 'ar' ? 'font-arabic' : ''}`} style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      {notification && (
        <div className="fixed top-2 left-2 right-2 sm:left-4 sm:right-4 z-[100] bg-slate-900 text-white p-3 sm:p-4 rounded-2xl sm:rounded-3xl shadow-2xl flex items-start gap-2 sm:gap-3 animate-in slide-in-from-top-4 duration-300" style={{ marginLeft: 'max(8px, env(safe-area-inset-left))', marginRight: 'max(8px, env(safe-area-inset-right))' }}>
          <div className="bg-orange-600 p-1.5 sm:p-2 rounded-lg sm:rounded-xl flex-shrink-0"><Bell className="w-3.5 sm:w-4 h-3.5 sm:h-4" /></div>
          <div className="overflow-hidden"><p className="font-extrabold text-[9px] sm:text-[10px] uppercase text-orange-400 leading-tight">{notification.title}</p><p className="text-xs sm:text-sm font-semibold leading-snug">{notification.body}</p></div>
        </div>
      )}

      {isHeaderVisible && (
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-lg border-b border-slate-200 safe-pt safe-pl safe-pr">
          <div className="flex items-center justify-between gap-4 px-4 py-4">
            <div className="flex items-center gap-3 flex-shrink-0 min-w-0">
              {view !== 'HOME' ? (
                <button onClick={handleBack} className="p-2.5 hover:bg-slate-100 rounded-xl transition-all active:scale-95 flex-shrink-0">
                  <ArrowLeft className={`w-6 h-6 text-slate-700 ${language === 'ar' ? 'rotate-180' : ''}`} />
                </button>
              ) : <img src="/principal_page.png" alt="Veetaa" className="h-10 w-auto object-contain" />}
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <button
                onClick={() => {
                  if (cart.length > 0) {
                    if (!user) {
                      setReturnPixel('CHECKOUT');
                      setView('LOGIN');
                    } else {
                      setView('CHECKOUT');
                    }
                  } else {
                    setView('HISTORY');
                  }
                }}
                className={`relative p-2.5 rounded-xl transition-all active:scale-95 ${cart.length > 0 ? 'bg-orange-100' : 'hover:bg-slate-100'}`}
              >
                <ShoppingCart className={`w-6 h-6 ${cart.length > 0 ? 'text-orange-600' : 'text-slate-600'}`} />
                {cart.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-orange-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                    {cart.length}
                  </span>
                )}
              </button>
              {user ? (
                <button
                  onClick={() => setView('SETTINGS')}
                  className="w-10 h-10 rounded-full flex items-center justify-center border-2 border-orange-200 bg-orange-50 text-orange-600 hover:bg-orange-100 transition-all active:scale-95 flex-shrink-0"
                >
                  <User className="w-5 h-5" />
                </button>
              ) : (
                <button
                  onClick={() => setView('LOGIN')}
                  className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-slate-200"
                >
                  {t('login')}
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      <main className="flex-1 overflow-y-auto w-full pb-4 px-3">
        {view === 'WELCOME' && <Welcome language={language} onStart={() => setView('HOME')} />}
        {view === 'LOGIN' && <Login language={language} onLogin={handleLoginSuccess} onGoToSignup={() => { setPendingEmail(''); setPendingPassword(''); setView('SIGNUP'); }} onForgotPassword={handleForgotPassword} initialEmail={pendingEmail} initialPassword={pendingPassword} />}
        {view === 'SIGNUP' && <Signup language={language} onSignup={handleSignupSuccess} onGoToLogin={() => { setPendingEmail(''); setPendingPassword(''); setView('LOGIN'); }} />}
        {view === 'EMAIL_VERIFICATION' && <EmailVerification language={language} email={pendingEmail} onGoToLogin={() => setView('LOGIN')} />}
        {view === 'EMAIL_VERIFIED' && <EmailVerified language={language} onContinue={() => setView('LOGIN')} />}
        {view === 'OTP_VERIFICATION' && <OtpVerification phone={pendingPhone} password={pendingPassword} onVerified={handleOtpVerified} onBack={() => setView('LOGIN')} />}
        {view === 'PASSWORD_RESET' && <PasswordReset language={language} phone={pendingPhone} onSuccess={handlePasswordResetSuccess} onBack={() => setView('LOGIN')} />}
        {view === 'PERMISSIONS' && <PermissionsRequest language={language} onGranted={handlePermissionsGranted} />}
        {view === 'HOME' && <Home
          language={language}
          isExplorerMode={isExplorerMode}
          stores={storesWithProducts}
          categories={categoriesData}
          onSelectCategory={(catId) => { setSelectedCategory(catId); setView('CATEGORY'); }}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
          onToggleExplorer={setIsExplorerMode}
          onSelectProduct={(p) => { setSelectedProduct(p); setView('PRODUCT_ORDER'); }}
          onSelectStore={(s) => { setSelectedStore(s); setView('STORE'); }}
          onSeeMoreStores={() => setView('ALL_STORES')}
        />}
        {view === 'ALL_STORES' && (
          <AllStores
            stores={storesWithProducts}
            language={language}
            categories={categoriesData}
            subCategories={subCategoriesData}
            onSelectStore={(store) => {
              setSelectedStore(store);
              setView('STORE');
            }}
          />
        )}

        {view === 'CATEGORY' && selectedCategory && (
          <CategoryDetail
            language={language}
            category={selectedCategory}
            stores={storesWithProducts}
            categories={categoriesData}
            subCategories={subCategoriesData}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onSelectStore={(store) => {
              setSelectedStore(store);
              setView('STORE');
            }}
          />
        )}
        {view === 'FAVORITES' && <Favorites language={language} stores={storesWithProducts} favorites={favorites} onToggleFavorite={toggleFavorite} onSelectStore={(s) => { setSelectedStore(s); setView('STORE'); }} />}
        {view === 'HISTORY' && <History language={language} orders={orders} onOrderAgain={(o) => { setCart(o.items); setView('CHECKOUT'); }} onTrack={() => setView('TRACKING')} />}
        {view === 'SETTINGS' && <Settings language={language} onLanguageChange={handleLanguageChange} user={user} onEditProfile={handleEditProfile} onLogout={handleLogout} onHelp={() => setView('HELP')} onGoFavorites={() => setView('FAVORITES')} onNotifications={() => setView('NOTIFICATIONS')} onPrivacy={() => setView('PRIVACY')} />}
        {view === 'PROFILE_EDIT' && <ProfileEdit user={user} language={language} onBack={handleBack} onSave={handleProfileSave} />}
        {view === 'HELP' && <Help language={language} onBack={() => setView('SETTINGS')} />}
        {view === 'PRIVACY' && <Privacy language={language} onBack={() => setView('SETTINGS')} />}
        {view === 'NOTIFICATIONS' && <Notifications language={language} onBack={() => setView('SETTINGS')} />}
        {view === 'TRACKING' && <Tracking language={language} orders={orders} onBack={() => setView('HOME')} />}
        {view === 'STORE' && selectedStore && (
          <StoreDetail
            store={selectedStore}
            language={language}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onSelectProduct={(p) => { setSelectedProduct(p); setView('PRODUCT_ORDER'); }}
            cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
            onViewCart={() => {
              if (!user) {
                setReturnPixel('CHECKOUT');
                setView('LOGIN');
              } else {
                setView('CHECKOUT');
              }
            }}
            onCheckout={(text, image, price) => {
              const customProduct: Product = {
                id: 'custom-' + Date.now(),
                name: text ? (text.length > 20 ? text.substring(0, 20) + '...' : text) : (selectedStore.type === 'prescription' ? 'Ordonnance' : 'Commande spéciale'),
                price: price || 20,
                image: image || selectedStore.image,
                storeId: selectedStore.id,
                storeName: selectedStore.name,
                category: selectedStore.category
              };
              handleAddToCart(customProduct, 1, text, image || undefined);
            }}
          />
        )}
        {view === 'PRODUCT_ORDER' && selectedProduct && (
          <ProductOrderView
            product={selectedProduct}
            category={selectedCategory!}
            language={language}
            onConfirm={(p, q, t, i) => {
              handleAddToCart(p, q, t, i || undefined);
              handleBack();
            }}
          />
        )}
        {view === 'CHECKOUT' && (
          <Checkout
            language={language}
            user={user}
            cart={cart}
            textOrder={textOrder}
            prescriptionImage={prescriptionImage}
            total={cartTotal}
            deliveryFee={deliveryFee}
            selectedStore={selectedStore}
            selectedCategory={selectedCategory!}
            onPlaceOrder={saveOrder}
            onUpdateCartItem={updateCartItemQuantity}
            onRemoveCartItem={removeCartItem}
            onBack={handleBack}
          />
        )}
        {view === 'CONFIRMATION' && currentOrder && (
          <Confirmation
            language={language}
            order={currentOrder}
            onHome={() => setView('HOME')}
            onTrack={() => setView('TRACKING')}
            onRate={handleRateOrder}
          />
        )}
        {/* Persistent Floating Cart Button */}
        {cart.length > 0 && !['WELCOME', 'LOGIN', 'SIGNUP', 'OTP', 'EMAIL_VERIFICATION', 'EMAIL_VERIFIED', 'PASSWORD_RESET', 'PERMISSIONS', 'CHECKOUT', 'CONFIRMATION'].includes(view) && (
          <div className="fixed bottom-24 right-6 z-40 animate-in fade-in zoom-in duration-500">
            <button
              onClick={() => {
                if (!user) {
                  setReturnPixel('CHECKOUT');
                  setView('LOGIN');
                } else {
                  setView('CHECKOUT');
                }
              }}
              className="bg-slate-900 text-white h-16 w-16 rounded-full shadow-2xl flex items-center justify-center active:scale-95 transition-all group border-4 border-white/20 relative"
            >
              <ShoppingCart className="w-7 h-7" />
              <div className="absolute -top-1 -left-1 bg-orange-600 text-white text-[10px] font-black w-6 h-6 flex items-center justify-center rounded-full border-2 border-slate-900 shadow-lg">
                {cart.reduce((acc, item) => acc + item.quantity, 0)}
              </div>
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
