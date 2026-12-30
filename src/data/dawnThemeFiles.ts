export interface DawnThemeFile {
  id: string;
  path: string;
  action: 'Create New File' | 'Alternative (.liquid)';
  language: 'json' | 'liquid';
  summary: string;
  code: string;
}

export const DAWN_THEME_FILES: DawnThemeFile[] = [
  {
    id: 'template-json',
    path: 'templates/collection.with-variants.json',
    action: 'Create New File',
    language: 'json',
    summary:
      'Recommended Dawn Online Store 2.0 collection template. Duplicates templates/collection.json and points the product grid to the new main-collection-product-grid-variants section while preserving Theme Editor settings.',
    code: `{
  "sections": {
    "banner": {
      "type": "main-collection-banner",
      "settings": {
        "show_collection_description": true,
        "show_collection_image": false,
        "color_scheme": "scheme-1"
      }
    },
    "product-grid": {
      "type": "main-collection-product-grid-variants",
      "settings": {
        "products_per_page": 16,
        "columns_desktop": 4,
        "color_scheme": "scheme-1",
        "image_ratio": "adapt",
        "image_shape": "default",
        "show_secondary_image": false,
        "show_vendor": false,
        "show_rating": false,
        "quick_add": "none",
        "enable_filtering": true,
        "filter_type": "horizontal",
        "enable_sorting": true,
        "columns_mobile": "2",
        "padding_top": 36,
        "padding_bottom": 36
      }
    }
  },
  "order": [
    "banner",
    "product-grid"
  ]
}`,
  },
  {
    id: 'section-liquid',
    path: 'sections/main-collection-product-grid-variants.liquid',
    action: 'Create New File',
    language: 'liquid',
    summary:
      'Custom Dawn collection grid section. Preserves Dawn CSS grid, facets filter bar, sort bar, and pagination, while looping through collection.products -> product.variants and deduplicating by unique Color value.',
    code: `{{ 'template-collection.css' | asset_url | stylesheet_tag }}
{{ 'component-card.css' | asset_url | stylesheet_tag }}
{{ 'component-price.css' | asset_url | stylesheet_tag }}

{%- if section.settings.image_shape == 'blob' -%}
  {{ 'mask-blobs.css' | asset_url | stylesheet_tag }}
{%- endif -%}

{%- style -%}
  .section-{{ section.id }}-padding {
    padding-top: {{ section.settings.padding_top | times: 0.75 | round: 0 }}px;
    padding-bottom: {{ section.settings.padding_bottom | times: 0.75 | round: 0 }}px;
  }

  @media screen and (min-width: 750px) {
    .section-{{ section.id }}-padding {
      padding-top: {{ section.settings.padding_top }}px;
      padding-bottom: {{ section.settings.padding_bottom }}px;
    }
  }
{%- endstyle -%}

<div class="section-{{ section.id }}-padding gradient color-{{ section.settings.color_scheme }}">
  {%- paginate collection.products by section.settings.products_per_page -%}
    {% comment %} Sort is the first tabbable element when filter type is vertical {% endcomment %}
    {%- if section.settings.enable_sorting and section.settings.filter_type == 'vertical' -%}
      <facet-filters-form class="facets facets-vertical-sort page-width small-hide">
        <form class="facets-vertical-form" id="FacetSortForm">
          <div class="facet-filters sorting caption">
            <div class="facet-filters__field">
              <h2 class="facet-filters__label caption-large text-body">
                <label for="SortBy">{{ 'products.facets.sort_by_label' | t }}</label>
              </h2>
              <div class="select">
                {%- assign sort_by = collection.sort_by | default: collection.default_sort_by -%}
                <select
                  name="sort_by"
                  class="facet-filters__sort select__select caption-large"
                  id="SortBy"
                  aria-describedby="a11y-refresh-page-message"
                >
                  {%- for option in collection.sort_options -%}
                    <option
                      value="{{ option.value | escape }}"
                      {% if option.value == sort_by %}
                        selected="selected"
                      {% endif %}
                    >
                      {{ option.name | escape }}
                    </option>
                  {%- endfor -%}
                </select>
                <span class="svg-wrapper">
                  {{- 'icon-caret.svg' | inline_asset_content -}}
                </span>
              </div>
            </div>
          </div>

          <div class="product-count-vertical light" role="status">
            <h2 class="product-count__text text-body">
              <span id="ProductCountDesktop">
                {%- if collection.results_count -%}
                  {{
                    'templates.search.results_with_count'
                    | t: terms: collection.terms, count: collection.results_count
                  }}
                {%- elsif collection.products_count == collection.all_products_count -%}
                  {{ 'products.facets.product_count_simple' | t: count: collection.products_count }}
                {%- else -%}
                  {{
                    'products.facets.product_count'
                    | t: product_count: collection.products_count, count: collection.all_products_count
                  }}
                {%- endif -%}
              </span>
            </h2>
            {%- render 'loading-spinner' -%}
          </div>
        </form>
      </facet-filters-form>
    {%- endif -%}

    <div class="{% if section.settings.filter_type == 'vertical' %} facets-vertical page-width{% endif %}">
      {{ 'component-facets.css' | asset_url | stylesheet_tag }}
      <script src="{{ 'facets.js' | asset_url }}" defer="defer"></script>

      {%- if section.settings.enable_filtering or section.settings.enable_sorting -%}
        <aside
          aria-labelledby="verticalTitle"
          class="facets-wrapper{% unless section.settings.enable_filtering %} facets-wrapper--no-filters{% endunless %}{% if section.settings.filter_type != 'vertical' %} page-width{% endif %}"
          id="main-collection-filters"
          data-id="{{ section.id }}"
        >
          {% render 'facets',
            results: collection,
            enable_filtering: section.settings.enable_filtering,
            enable_sorting: section.settings.enable_sorting,
            filter_type: section.settings.filter_type,
            paginate: paginate
          %}
        </aside>
      {%- endif -%}

      <div
        class="product-grid-container{% if settings.animations_reveal_on_scroll %} scroll-trigger animate--slide-in{% endif %}"
        id="ProductGridContainer"
        {% if settings.animations_reveal_on_scroll %}
          data-cascade
        {% endif %}
      >
        {%- if collection.products.size == 0 -%}
          <div class="collection collection--empty page-width" id="product-grid" data-id="{{ section.id }}">
            <div class="loading-overlay gradient"></div>
            <div class="title-wrapper center">
              <h2 class="title title--primary">
                {{ 'sections.collection_template.empty' | t -}}
                <br>
                {{
                  'sections.collection_template.use_fewer_filters_html'
                  | t: link: collection.url, class: 'underlined-link link'
                }}
              </h2>
            </div>
          </div>
        {%- else -%}
          <div class="collection{% if section.settings.filter_type != 'vertical' %} page-width{% endif %}">
            <div class="loading-overlay gradient"></div>
            <ul
              id="product-grid"
              data-id="{{ section.id }}"
              class="
                grid product-grid grid--{{ section.settings.columns_mobile }}-col-tablet-down
                grid--{{ section.settings.columns_desktop }}-col-desktop
              "
            >
              {%- assign rendered_card_index = 0 -%}
              {%- for product in collection.products -%}
                {%- comment -%} Locate the Color / Colour option index dynamically {%- endcomment -%}
                {%- assign color_option_index = nil -%}
                {%- for option in product.options_with_values -%}
                  {%- assign option_name_lc = option.name | downcase | strip -%}
                  {%- if option_name_lc == 'color' or option_name_lc == 'colour' -%}
                    {%- assign color_option_index = forloop.index0 -%}
                    {%- break -%}
                  {%- endif -%}
                {%- endfor -%}

                {%- if color_option_index != nil -%}
                  {%- assign seen_colors = '||' -%}
                  {%- for variant in product.variants -%}
                    {%- assign color_value = variant.options[color_option_index] | strip -%}
                    {%- assign color_key = color_value | downcase -%}
                    {%- assign color_token = '||' | append: color_key | append: '||' -%}

                    {%- unless seen_colors contains color_token -%}
                      {%- assign seen_colors = seen_colors | append: color_key | append: '||' -%}
                      {%- assign rendered_card_index = rendered_card_index | plus: 1 -%}
                      {%- assign lazy_load = false -%}
                      {%- if rendered_card_index > 2 -%}
                        {%- assign lazy_load = true -%}
                      {%- endif -%}

                      <li
                        class="grid__item{% if settings.animations_reveal_on_scroll %} scroll-trigger animate--slide-in{% endif %}"
                        {% if settings.animations_reveal_on_scroll %}
                          data-cascade
                          style="--animation-order: {{ rendered_card_index }};"
                        {% endif %}
                      >
                        {% render 'card-variant',
                          card_product: product,
                          card_variant: variant,
                          color_value: color_value,
                          media_aspect_ratio: section.settings.image_ratio,
                          image_shape: section.settings.image_shape,
                          show_vendor: section.settings.show_vendor,
                          lazy_load: lazy_load,
                          section_id: section.id
                        %}
                      </li>
                    {%- endunless -%}
                  {%- endfor -%}
                {%- else -%}
                  {%- comment -%} Fallback for products without a Color option {%- endcomment -%}
                  {%- assign rendered_card_index = rendered_card_index | plus: 1 -%}
                  {%- assign lazy_load = false -%}
                  {%- if rendered_card_index > 2 -%}
                    {%- assign lazy_load = true -%}
                  {%- endif -%}
                  <li
                    class="grid__item{% if settings.animations_reveal_on_scroll %} scroll-trigger animate--slide-in{% endif %}"
                    {% if settings.animations_reveal_on_scroll %}
                      data-cascade
                      style="--animation-order: {{ rendered_card_index }};"
                    {% endif %}
                  >
                    {% render 'card-product',
                      card_product: product,
                      media_aspect_ratio: section.settings.image_ratio,
                      image_shape: section.settings.image_shape,
                      show_secondary_image: section.settings.show_secondary_image,
                      show_vendor: section.settings.show_vendor,
                      show_rating: section.settings.show_rating,
                      lazy_load: lazy_load,
                      section_id: section.id
                    %}
                  </li>
                {%- endif -%}
              {%- endfor -%}
            </ul>

            {%- if paginate.pages > 1 -%}
              {% render 'pagination', paginate: paginate, anchor: '' %}
            {%- endif -%}
          </div>
        {%- endif -%}
      </div>
    </div>
  {%- endpaginate -%}
</div>

{% schema %}
{
  "name": "t:sections.main-collection-product-grid.name",
  "class": "section",
  "settings": [
    {
      "type": "range",
      "id": "products_per_page",
      "min": 8,
      "max": 36,
      "step": 4,
      "default": 16,
      "label": "t:sections.main-collection-product-grid.settings.products_per_page.label"
    },
    {
      "type": "range",
      "id": "columns_desktop",
      "min": 1,
      "max": 6,
      "step": 1,
      "default": 4,
      "label": "t:sections.main-collection-product-grid.settings.columns_desktop.label"
    },
    {
      "type": "color_scheme",
      "id": "color_scheme",
      "label": "t:sections.all.colors.label",
      "info": "t:sections.all.colors.has_cards_info",
      "default": "scheme-1"
    },
    {
      "type": "header",
      "content": "t:sections.main-collection-product-grid.settings.header__3.content"
    },
    {
      "type": "select",
      "id": "image_ratio",
      "options": [
        {
          "value": "adapt",
          "label": "t:sections.main-collection-product-grid.settings.image_ratio.options__1.label"
        },
        {
          "value": "portrait",
          "label": "t:sections.main-collection-product-grid.settings.image_ratio.options__2.label"
        },
        {
          "value": "square",
          "label": "t:sections.main-collection-product-grid.settings.image_ratio.options__3.label"
        }
      ],
      "default": "adapt",
      "label": "t:sections.main-collection-product-grid.settings.image_ratio.label"
    },
    {
      "type": "select",
      "id": "image_shape",
      "options": [
        {
          "value": "default",
          "label": "t:sections.all.image_shape.options__1.label"
        },
        {
          "value": "arch",
          "label": "t:sections.all.image_shape.options__2.label"
        },
        {
          "value": "round",
          "label": "t:sections.all.image_shape.options__8.label"
        }
      ],
      "default": "default",
      "label": "t:sections.all.image_shape.label"
    },
    {
      "type": "checkbox",
      "id": "show_secondary_image",
      "default": false,
      "label": "t:sections.main-collection-product-grid.settings.show_secondary_image.label"
    },
    {
      "type": "checkbox",
      "id": "show_vendor",
      "default": false,
      "label": "t:sections.main-collection-product-grid.settings.show_vendor.label"
    },
    {
      "type": "checkbox",
      "id": "show_rating",
      "default": false,
      "label": "t:sections.main-collection-product-grid.settings.show_rating.label"
    },
    {
      "type": "select",
      "id": "quick_add",
      "default": "none",
      "label": "t:sections.main-collection-product-grid.settings.quick_add.label",
      "options": [
        {
          "value": "none",
          "label": "t:sections.main-collection-product-grid.settings.quick_add.options__1.label"
        }
      ]
    },
    {
      "type": "header",
      "content": "t:sections.main-collection-product-grid.settings.header__1.content"
    },
    {
      "type": "checkbox",
      "id": "enable_filtering",
      "default": true,
      "label": "t:sections.main-collection-product-grid.settings.enable_filtering.label"
    },
    {
      "type": "select",
      "id": "filter_type",
      "options": [
        {
          "value": "horizontal",
          "label": "t:sections.main-collection-product-grid.settings.filter_type.options__1.label"
        },
        {
          "value": "vertical",
          "label": "t:sections.main-collection-product-grid.settings.filter_type.options__2.label"
        },
        {
          "value": "drawer",
          "label": "t:sections.main-collection-product-grid.settings.filter_type.options__3.label"
        }
      ],
      "default": "horizontal",
      "label": "t:sections.main-collection-product-grid.settings.filter_type.label"
    },
    {
      "type": "checkbox",
      "id": "enable_sorting",
      "default": true,
      "label": "t:sections.main-collection-product-grid.settings.enable_sorting.label"
    },
    {
      "type": "header",
      "content": "t:sections.main-collection-product-grid.settings.header_mobile.content"
    },
    {
      "type": "select",
      "id": "columns_mobile",
      "default": "2",
      "label": "t:sections.main-collection-product-grid.settings.columns_mobile.label",
      "options": [
        {
          "value": "1",
          "label": "t:sections.main-collection-product-grid.settings.columns_mobile.options__1.label"
        },
        {
          "value": "2",
          "label": "t:sections.main-collection-product-grid.settings.columns_mobile.options__2.label"
        }
      ]
    },
    {
      "type": "header",
      "content": "t:sections.all.padding.section_padding_heading"
    },
    {
      "type": "range",
      "id": "padding_top",
      "min": 0,
      "max": 100,
      "step": 4,
      "unit": "px",
      "default": 36,
      "label": "t:sections.all.padding.padding_top"
    },
    {
      "type": "range",
      "id": "padding_bottom",
      "min": 0,
      "max": 100,
      "step": 4,
      "unit": "px",
      "default": 36,
      "label": "t:sections.all.padding.padding_bottom"
    }
  ]
}
{% endschema %}`,
  },
  {
    id: 'snippet-card-variant',
    path: 'snippets/card-variant.liquid',
    action: 'Create New File',
    language: 'liquid',
    summary:
      'Variant card snippet mirroring Dawn card-product.liquid markup. Displays the variant image (falling back to product.featured_image), "Product Title - Color", exact variant.price | money, and direct variant.url link.',
    code: `{% comment %}
  Renders a single color-variant product card matching Dawn's card-product styling.

  Accepts:
  - card_product: {Object} Product Liquid object (required)
  - card_variant: {Object} Variant Liquid object (required)
  - color_value: {String} Color option value for the title suffix
  - media_aspect_ratio: {String} Size of the product image card (adapt | portrait | square)
  - image_shape: {String} Image mask shape
  - show_vendor: {Boolean} Show the product vendor
  - lazy_load: {Boolean} Lazy load card image
  - section_id: {String} Section ID for accessible headings
{% endcomment %}

{%- assign card_media = card_variant.featured_media | default: card_variant.image | default: card_product.featured_image -%}
{%- assign variant_title = card_product.title | escape | append: ' - ' | append: color_value | escape -%}

{%- liquid
  assign ratio = 1
  if card_media and media_aspect_ratio == 'portrait'
    assign ratio = 0.8
  elsif card_media and media_aspect_ratio == 'adapt'
    assign ratio = card_media.aspect_ratio | default: 1
  endif
  if ratio == 0 or ratio == nil
    assign ratio = 1
  endif
-%}

<div class="card-wrapper product-card-wrapper underline-links-hover">
  <div
    class="
      card card--{{ settings.card_style }}
      {% if card_media %} card--media{% else %} card--text{% endif %}
      {% if settings.card_style == 'card' %} color-{{ settings.card_color_scheme }} gradient{% endif %}
      {% if image_shape and image_shape != 'default' %} card--shape{% endif %}
    "
    style="--ratio-percent: {{ 1 | divided_by: ratio | times: 100 }}%;"
  >
    <div
      class="card__inner {% if settings.card_style == 'standard' %}color-{{ settings.card_color_scheme }} gradient{% endif %}{% if card_media or settings.card_style == 'standard' %} ratio{% endif %}"
      style="--ratio-percent: {{ 1 | divided_by: ratio | times: 100 }}%;"
    >
      {%- if card_media -%}
        <div class="card__media{% if image_shape and image_shape != 'default' %} shape--{{ image_shape }} color-{{ settings.card_color_scheme }} gradient{% endif %}">
          <div class="media media--transparent media--hover-effect">
            <img
              srcset="
                {%- if card_media.width >= 165 -%}{{ card_media | image_url: width: 165 }} 165w,{%- endif -%}
                {%- if card_media.width >= 360 -%}{{ card_media | image_url: width: 360 }} 360w,{%- endif -%}
                {%- if card_media.width >= 533 -%}{{ card_media | image_url: width: 533 }} 533w,{%- endif -%}
                {%- if card_media.width >= 720 -%}{{ card_media | image_url: width: 720 }} 720w,{%- endif -%}
                {%- if card_media.width >= 940 -%}{{ card_media | image_url: width: 940 }} 940w,{%- endif -%}
                {{ card_media | image_url }} {{ card_media.width }}w
              "
              src="{{ card_media | image_url: width: 533 }}"
              sizes="(min-width: {{ settings.page_width }}px) {{ settings.page_width | minus: 130 | divided_by: 4 }}px, (min-width: 990px) calc((100vw - 130px) / 4), (min-width: 750px) calc((100vw - 120px) / 3), calc((100vw - 35px) / 2)"
              alt="{{ card_media.alt | default: variant_title | escape }}"
              class="motion-reduce"
              {% unless lazy_load == false %}
                loading="lazy"
              {% endunless %}
              width="{{ card_media.width }}"
              height="{{ card_media.height }}"
            >
          </div>
        </div>
      {%- endif -%}

      <div class="card__content">
        <div class="card__information">
          <h3 class="card__heading">
            <a
              href="{{ card_variant.url }}"
              id="StandardCardNoMediaLink-{{ section_id }}-{{ card_variant.id }}"
              class="full-unstyled-link"
              aria-labelledby="StandardCardNoMediaLink-{{ section_id }}-{{ card_variant.id }}"
            >
              {{ variant_title }}
            </a>
          </h3>
        </div>
      </div>
    </div>

    <div class="card__content">
      <div class="card__information">
        <h3 class="card__heading{% if card_media or settings.card_style == 'standard' %} h5{% endif %}">
          <a
            href="{{ card_variant.url }}"
            id="CardLink-{{ section_id }}-{{ card_variant.id }}"
            class="full-unstyled-link"
            aria-labelledby="CardLink-{{ section_id }}-{{ card_variant.id }}"
          >
            {{ variant_title }}
          </a>
        </h3>

        <div class="card-information">
          {%- if show_vendor -%}
            <span class="visually-hidden">{{ 'accessibility.vendor' | t }}</span>
            <div class="caption-with-letter-spacing light">{{ card_product.vendor }}</div>
          {%- endif -%}

          <div class="price{% if card_variant.compare_at_price > card_variant.price %} price--on-sale{% endif %}">
            <div class="price__container">
              {%- if card_variant.compare_at_price > card_variant.price -%}
                <div class="price__sale">
                  <span class="visually-hidden visually-hidden--inline">{{ 'products.product.price.sale_price' | t }}</span>
                  <span class="price-item price-item--sale price-item--last">
                    {{ card_variant.price | money }}
                  </span>
                  <span class="visually-hidden visually-hidden--inline">{{ 'products.product.price.regular_price' | t }}</span>
                  <span>
                    <s class="price-item price-item--regular">
                      {{ card_variant.compare_at_price | money }}
                    </s>
                  </span>
                </div>
              {%- else -%}
                <div class="price__regular">
                  <span class="visually-hidden visually-hidden--inline">{{ 'products.product.price.regular_price' | t }}</span>
                  <span class="price-item price-item--regular">
                    {{ card_variant.price | money }}
                  </span>
                </div>
              {%- endif -%}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>`,
  },
  {
    id: 'template-liquid',
    path: 'templates/collection.with-variants.liquid',
    action: 'Alternative (.liquid)',
    language: 'liquid',
    summary:
      'Use this ONLY if you specifically require a .liquid file instead of Dawn OS 2.0 JSON templates. Both register the "with-variants" template suffix in Shopify Admin, though JSON is recommended for Theme Editor controls.',
    code: `{% comment %}
  Alternative Liquid template if you must use templates/collection.with-variants.liquid
  instead of Dawn's standard Online Store 2.0 templates/collection.with-variants.json.
{% endcomment %}

{% section 'main-collection-banner' %}
{% section 'main-collection-product-grid-variants' %}`,
  },
];
