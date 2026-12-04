export type ProductCategory = 'Women' | 'Men'

export type ProductColor = {
  name: string
  hex: string
  image: string
}

export type Product = {
  id: string
  /** Database id when the product comes from the shared Supabase catalog. */
  dbId?: string
  name: string
  nameAr?: string
  descriptionAr?: string
  price: number
  category: ProductCategory
  description: string
  image: string
  sizes: string[]
  colors: ProductColor[]
  featured?: boolean
  /** True when every size/colour option is out of stock in the admin. */
  soldOut?: boolean
}

export type CartItem = {
  /** product.id + size + color, unique per cart line */
  key: string
  product: Product
  size: string
  color: string
  quantity: number
}
