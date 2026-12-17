Spaced.VerticalMedium
    Search
    Grid.Medium
        Card.Container
            Card.Header
                Box class=flex items-center justify-between
                    Heading.Medium("")
                    <ArrowUpRight /> (from lucide)
            Card.Body
                Divide.Vertical class=rounded-md border-gray-300/8 border
                    Text.Base($instance.totalExposedServices)
                    Text.Base($instance.totalServices)
                    Text.Base($instance.totalUtilities)

            